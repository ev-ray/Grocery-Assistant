"use client";

import { ChevronRight, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { NavBar } from "@/components/NavBar";
import { PantrySheet } from "@/components/PantrySheet";
import { getIngredient, ingredientById } from "@/lib/catalog";
import { usablePantryQuantity } from "@/lib/planner";
import { plural } from "@/lib/text";
import type { Ingredient } from "@/lib/types";
import { formatQuantity } from "@/lib/units";

function expiryLabel(iso: string | null): { text: string; soon: boolean } | null {
  if (!iso) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(`${iso}T00:00:00`);
  const days = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (days < 0) return { text: "Past its date", soon: true };
  if (days === 0) return { text: "Use today", soon: true };
  if (days === 1) return { text: "Use by tomorrow", soon: true };
  if (days <= 6) return { text: `Use by ${d.toLocaleDateString(undefined, { weekday: "long" })}`, soon: days <= 3 };
  return { text: `Use by ${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`, soon: false };
}

export default function KitchenPage() {
  const { pantry, products, household, members, userId, updateHousehold, signOut, showToast } = useApp();
  const [target, setTarget] = useState<Ingredient | "add" | null>(null);

  const now = new Date();
  const onHand = pantry
    .filter((p) => !ingredientById.get(p.ingredient_id)?.staple && (p.quantity ?? 0) > 0)
    .sort((a, b) => (a.expires_on ?? "9999").localeCompare(b.expires_on ?? "9999"));
  const lowStaples = pantry.filter((p) => ingredientById.get(p.ingredient_id)?.staple && p.status !== "have");
  const productCount = new Set(products.map((p) => p.ingredient_id)).size;
  const meals = household?.meals_per_week ?? 5;

  return (
    <div className="screen">
      <NavBar title="Kitchen" large />
      <div className="content">
        <section className="section" aria-labelledby="on-hand">
          <div className="section-head">
            <h2 className="section-label" id="on-hand">On hand</h2>
          </div>
          <div className="card">
            {onHand.map((p) => {
              const ing = getIngredient(p.ingredient_id);
              const useBy = expiryLabel(p.expires_on);
              const usable = usablePantryQuantity(p, now) > 0;
              return (
                <button type="button" className="row" key={p.ingredient_id} onClick={() => setTarget(ing)}>
                  <div className="row-main">
                    <div className="row-title">{ing.name}</div>
                    {useBy && <div className={useBy.soon || !usable ? "row-meta warning" : "row-meta"}>{useBy.text}</div>}
                  </div>
                  <span className="row-value num">{formatQuantity(p.quantity ?? 0, ing.unit)}</span>
                  <ChevronRight size={18} className="chevron" aria-hidden />
                </button>
              );
            })}
            <button type="button" className="row tint t-headline" onClick={() => setTarget("add")}>
              <Plus size={20} aria-hidden /> Add something you have
            </button>
          </div>
          <p className="section-foot">Leftovers from each order land here, so the next week’s list buys less.</p>
        </section>

        <section className="section">
          <div className="card">
            <Link className="row" href="/kitchen/staples">
              <div className="row-main">
                <div className="row-title">Staples</div>
                <div className="row-meta">Oil, spices, sauces and other basics</div>
              </div>
              {lowStaples.length > 0 && <span className="row-value warning">{lowStaples.length} to restock</span>}
              <ChevronRight size={18} className="chevron" aria-hidden />
            </Link>
            <Link className="row" href="/kitchen/products">
              <div className="row-main">
                <div className="row-title">Walmart products</div>
                <div className="row-meta">What goes in the cart for each ingredient</div>
              </div>
              <span className="row-value num">{productCount}</span>
              <ChevronRight size={18} className="chevron" aria-hidden />
            </Link>
          </div>
        </section>

        {household && (
          <section className="section" aria-labelledby="household">
            <h2 className="section-label" id="household">{household.name}</h2>
            <div className="card">
              <div className="row">
                <div className="row-main row-title">Dinners per week</div>
                <div className="stepper" role="group" aria-label="Dinners per week">
                  <button type="button" aria-label="Fewer" disabled={meals <= 1} onClick={() => updateHousehold({ meals_per_week: meals - 1 })}>
                    <Minus size={16} aria-hidden />
                  </button>
                  <i />
                  <button type="button" aria-label="More" disabled={meals >= 7} onClick={() => updateHousehold({ meals_per_week: meals + 1 })}>
                    <Plus size={16} aria-hidden />
                  </button>
                </div>
                <span className="row-value num" style={{ minWidth: 16, textAlign: "right", color: "var(--label)" }}>{meals}</span>
              </div>
              {members.map((m) => (
                <div className="row" key={m.user_id}>
                  <div className="row-main row-title">{m.display_name ?? "Member"}</div>
                  {m.user_id === userId && <span className="row-value">You</span>}
                </div>
              ))}
              <button
                type="button"
                className="row"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(household.invite_code);
                    showToast("Invite code copied");
                  } catch {
                    showToast(`Invite code: ${household.invite_code}`);
                  }
                }}
              >
                <div className="row-main">
                  <div className="row-title">Invite code</div>
                  <div className="row-meta">Share it so someone can join from their phone</div>
                </div>
                <span className="row-value num t-headline" style={{ color: "var(--tint)", letterSpacing: 1 }}>{household.invite_code}</span>
              </button>
            </div>
            <p className="section-foot">{plural(members.length, "person", "people")} in this household. Picks, lists and ratings sync between you.</p>
          </section>
        )}

        <section className="section">
          <div className="card">
            <button type="button" className="row" style={{ color: "var(--danger)", justifyContent: "center" }} onClick={signOut}>
              Sign out
            </button>
          </div>
        </section>
      </div>
      <PantrySheet target={target} onClose={() => setTarget(null)} />
    </div>
  );
}
