"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "./AppProvider";
import { Sheet } from "./Sheet";
import { ingredients } from "@/lib/catalog";
import type { Ingredient, PantryItem } from "@/lib/types";

const UNIT_LABEL: Record<string, string> = { each: "count", oz: "oz", clove: "cloves", stalk: "stalks", bunch: "bunches", can: "cans", slice: "slices", cup: "cups", tbsp: "tbsp", tsp: "tsp", inch: "inches" };

function isoInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

interface PantrySheetProps {
  /** Ingredient to edit, "add" to pick one first, or null when closed. */
  target: Ingredient | "add" | null;
  onClose: () => void;
}

export function PantrySheet({ target, onClose }: PantrySheetProps) {
  const [picked, setPicked] = useState<Ingredient | null>(null);
  const ingredient = target === "add" ? picked : target;
  const close = () => {
    setPicked(null);
    onClose();
  };
  return (
    <Sheet open={target != null} onClose={close} title={ingredient?.name ?? "Add to Kitchen"}>
      {ingredient ? <PantryForm key={ingredient.id} ingredient={ingredient} onDone={close} /> : <Picker onPick={setPicked} />}
    </Sheet>
  );
}

function Picker({ onPick }: { onPick: (i: Ingredient) => void }) {
  const { pantry } = useApp();
  const [q, setQ] = useState("");
  const have = new Set(pantry.filter((p) => (p.quantity ?? 0) > 0).map((p) => p.ingredient_id));
  const matches = useMemo(() => {
    const term = q.trim().toLowerCase();
    return ingredients
      .filter((i) => !i.staple && !have.has(i.id) && (!term || i.name.toLowerCase().includes(term)))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 40);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, pantry]);
  return (
    <div>
      <label className="search-field" style={{ marginBottom: 14 }}>
        <Search size={18} aria-hidden />
        <input id="pantry-search" type="search" placeholder="Chicken thighs, rice, feta…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ingredients" />
      </label>
      <div className="card">
        {matches.map((i) => (
          <button type="button" className="row" key={i.id} onClick={() => onPick(i)}>
            <div className="row-main row-title">{i.name}</div>
          </button>
        ))}
        {matches.length === 0 && <p className="row t-subhead secondary">No ingredient by that name in the recipes.</p>}
      </div>
    </div>
  );
}

function PantryForm({ ingredient, onDone }: { ingredient: Ingredient; onDone: () => void }) {
  const { pantry, savePantry, removePantry } = useApp();
  const existing = pantry.find((p) => p.ingredient_id === ingredient.id);
  const [qty, setQty] = useState(existing?.quantity != null ? String(Math.round(existing.quantity * 100) / 100) : "");
  const [expires, setExpires] = useState(existing?.expires_on ?? (ingredient.shelfLifeDays < 365 ? isoInDays(ingredient.shelfLifeDays) : ""));
  const [error, setError] = useState<string | null>(null);
  const unit = UNIT_LABEL[ingredient.unit] ?? ingredient.unit;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const n = parseFloat(qty);
    if (!(n > 0)) return setError(`Add how many ${unit} you have.`);
    const item: PantryItem = { ingredient_id: ingredient.id, quantity: n, status: "have", expires_on: expires || null };
    await savePantry(item);
    onDone();
  }

  return (
    <form onSubmit={save}>
      <div className="card">
        <label className="field">
          <span style={{ width: 96, color: "var(--label-2)" }}>Amount</span>
          <input id="pantry-qty" inputMode="decimal" placeholder="0" value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
          <span className="unit">{unit}</span>
        </label>
        <label className="field">
          <span style={{ width: 96, color: "var(--label-2)" }}>Use by</span>
          <input id="pantry-expires" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
        </label>
      </div>
      <p className="section-foot">The Menu favors dinners that use this up before the date.</p>
      {error && <p className="section-foot warning" role="alert">{error}</p>}
      <button type="submit" className="capsule block glass tinted" style={{ marginTop: 16 }}>Save</button>
      {existing && (
        <button
          type="button"
          className="capsule block"
          style={{ marginTop: 10, color: "var(--danger)" }}
          onClick={async () => {
            await removePantry(ingredient.id);
            onDone();
          }}
        >
          Used it up
        </button>
      )}
    </form>
  );
}
