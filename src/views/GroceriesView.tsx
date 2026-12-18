"use client";

import { ChevronRight, ShoppingCart } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { CATEGORY_LABELS, CATEGORY_ORDER, recipeById } from "@/lib/catalog";
import type { GroceryList, ListLine } from "@/lib/planner";
import { joinList, plural } from "@/lib/text";
import { formatPrice, formatQuantity } from "@/lib/units";

interface GroceriesViewProps {
  list: GroceryList;
  recipeIds: string[];
  onOpenLine: (line: ListLine) => void;
  /** Walmart add-to-cart link for every mapped item. */
  cartUrl: string;
  onCartOpened: () => void;
}

const recipeTitle = (id: string) => recipeById.get(id)?.title ?? id;

function LineRow({ line, onOpen }: { line: ListLine; onOpen: () => void }) {
  const unit = line.ingredient.unit;
  const pack = line.packages?.[0];
  const packCount = line.packages?.reduce((s, p) => s + p.count, 0) ?? 0;
  const usedBy = line.restock ? "Restocking" : `For ${joinList(line.usedBy.map(recipeTitle), 2)}`;

  return (
    <button type="button" className="row" onClick={onOpen} style={{ alignItems: "flex-start" }}>
      <div className="row-main">
        <div className="row-title">{line.ingredient.name}</div>
        {line.packages ? (
          <div className="row-sub">
            {packCount > 1 ? `${packCount} × ` : ""}
            {pack?.option.product_name}
          </div>
        ) : (
          <div className="row-sub">
            {formatQuantity(line.toBuy, unit)} needed · <span className="warning">No product yet</span>
          </div>
        )}
        <div className="row-meta">{usedBy}</div>
        {(line.wasteRisk || line.bulkSaving != null || line.fromPantry > 0) && (
          <div className="meta-line" style={{ marginTop: 8, columnGap: 6 }}>
            {line.wasteRisk && <span className="pill warning">{formatQuantity(line.leftover, unit)} left over</span>}
            {line.bulkSaving != null && <span className="pill">Bulk pack saves {formatPrice(line.bulkSaving)}</span>}
            {line.fromPantry > 0 && <span className="pill neutral">{formatQuantity(line.fromPantry, unit)} from pantry</span>}
          </div>
        )}
      </div>
      {line.cost != null && (
        <span className="row-value num t-subhead" style={{ paddingTop: 1, color: "var(--label)", fontWeight: 500 }}>
          {formatPrice(line.cost)}
        </span>
      )}
      <ChevronRight size={18} className="chevron" aria-hidden style={{ marginTop: 2 }} />
    </button>
  );
}

export function GroceriesView({ list, recipeIds, onOpenLine, cartUrl, onCartOpened }: GroceriesViewProps) {
  const itemCount = list.toBuy.reduce((s, l) => s + (l.packages ?? []).reduce((n, p) => n + p.count, 0), 0);
  const unmapped = list.toBuy.filter((l) => !l.packages);
  const priced = list.unmappedCount === 0 && list.unpricedCount === 0;
  const plates = recipeIds.map((id) => recipeById.get(id)).filter((r) => r?.image);

  const byCategory = CATEGORY_ORDER.map((cat) => ({
    cat,
    lines: list.toBuy.filter((l) => l.ingredient.category === cat && l.packages),
  })).filter((g) => g.lines.length > 0);

  if (recipeIds.length === 0) {
    return (
      <div className="screen">
        <NavBar title="Groceries" large />
        <div className="empty">
          <ShoppingCart size={44} strokeWidth={1.5} aria-hidden />
          <p className="t-title3">No groceries yet</p>
          <p className="t-subhead secondary">Pick dinners on the Menu tab. Their ingredients show up here, combined into one list.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen has-action-bar">
      <NavBar title="Groceries" large />
      <div className="content">
        <div className="section">
          <div className="card summary-card">
            <div className="plate-stack" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {plates.slice(0, 5).map((r) => <img key={r!.id} src={r!.image!.src} alt="" />)}
            </div>
            <div style={{ flex: 1 }}>
              <div className="t-title2 num">
                {list.estimatedTotal > 0 ? `${priced ? "" : "From "}${formatPrice(list.estimatedTotal)}` : plural(itemCount, "item")}
              </div>
              <div className="t-footnote secondary num">
                {plural(recipeIds.length, "dinner")} · {plural(list.toBuy.length, "ingredient")}
                {!priced && list.estimatedTotal > 0 ? " · some prices missing" : ""}
              </div>
            </div>
          </div>
        </div>

        {unmapped.length > 0 && (
          <section className="section" aria-labelledby="needs-product">
            <h2 className="section-label" id="needs-product">Choose a product · {unmapped.length}</h2>
            <div className="card">
              {unmapped.map((l) => (
                <LineRow key={l.ingredient.id} line={l} onOpen={() => onOpenLine(l)} />
              ))}
            </div>
            <p className="section-foot">You pick each product once. After that it goes into the cart on its own.</p>
          </section>
        )}

        {byCategory.map(({ cat, lines }) => (
          <section className="section" key={cat} aria-labelledby={`cat-${cat}`}>
            <h2 className="section-label" id={`cat-${cat}`}>{CATEGORY_LABELS[cat]}</h2>
            <div className="card">
              {lines.map((l) => (
                <LineRow key={l.ingredient.id} line={l} onOpen={() => onOpenLine(l)} />
              ))}
            </div>
          </section>
        ))}

        {list.covered.length > 0 && (
          <section className="section" aria-labelledby="covered">
            <h2 className="section-label" id="covered">Already in your kitchen</h2>
            <div className="card">
              {list.covered.map((l) => (
                <button type="button" className="row" key={l.ingredient.id} onClick={() => onOpenLine(l)}>
                  <div className="row-main">
                    <div className="row-title">{l.ingredient.name}</div>
                    <div className="row-meta">For {joinList(l.usedBy.map(recipeTitle), 2)}</div>
                  </div>
                  <span className="row-value num t-subhead">{formatQuantity(l.needed, l.ingredient.unit)}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {list.staples.length > 0 && (
          <section className="section" aria-labelledby="staples">
            <h2 className="section-label" id="staples">Staples you should have</h2>
            <div className="card">
              <p className="row t-subhead secondary">{list.staples.map((l) => l.ingredient.name.toLowerCase()).join(", ")}</p>
            </div>
            <p className="section-foot">Running low on one? Mark it in Kitchen and it’s added to the next order.</p>
          </section>
        )}
      </div>

      <div className="action-float">
        {itemCount > 0 ? (
          <a className="capsule block glass tinted" href={cartUrl} target="_blank" rel="noopener noreferrer" onClick={onCartOpened}>
            <ShoppingCart size={20} aria-hidden />
            Add {plural(itemCount, "item")} to Walmart cart
          </a>
        ) : (
          <button type="button" className="capsule block glass tinted" disabled>
            <ShoppingCart size={20} aria-hidden />
            Choose products first
          </button>
        )}
      </div>
    </div>
  );
}
