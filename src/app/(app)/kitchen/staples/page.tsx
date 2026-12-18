"use client";

import { useApp } from "@/components/AppProvider";
import { NavBar } from "@/components/NavBar";
import { CATEGORY_LABELS, CATEGORY_ORDER, ingredients } from "@/lib/catalog";
import type { PantryItem } from "@/lib/types";

const STATES: [PantryItem["status"], string][] = [
  ["have", "Have"],
  ["low", "Low"],
  ["out", "Out"],
];

export default function StaplesPage() {
  const { pantry, savePantry, removePantry } = useApp();
  const staples = ingredients.filter((i) => i.staple);
  const groups = CATEGORY_ORDER.map((cat) => ({ cat, items: staples.filter((i) => i.category === cat).sort((a, b) => a.name.localeCompare(b.name)) })).filter(
    (g) => g.items.length > 0,
  );

  return (
    <div className="screen">
      <NavBar title="Staples" back={{ href: "/kitchen", label: "Kitchen" }} />
      <div className="content">
        <p className="t-subhead secondary inset" style={{ marginBottom: 20 }}>
          The app assumes you have these. Mark one low or out and it’s added to the next order.
        </p>
        {groups.map(({ cat, items }) => (
          <section className="section" key={cat} aria-labelledby={`st-${cat}`}>
            <h2 className="section-label" id={`st-${cat}`}>{CATEGORY_LABELS[cat]}</h2>
            <div className="card">
              {items.map((i) => {
                const status = pantry.find((p) => p.ingredient_id === i.id)?.status ?? "have";
                return (
                  <div className="row" key={i.id}>
                    <div className="row-main row-title">{i.name}</div>
                    <div className="segmented compact" role="group" aria-label={i.name}>
                      {STATES.map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={status === value}
                          onClick={() =>
                            value === "have"
                              ? removePantry(i.id)
                              : savePantry({ ingredient_id: i.id, quantity: null, status: value, expires_on: null })
                          }
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
