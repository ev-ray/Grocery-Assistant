"use client";

import { ChevronRight, ShoppingCart } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { CATEGORY_LABELS, CATEGORY_ORDER, recipeById } from "@/lib/catalog";
import type { GroceryList, ListLine } from "@/lib/planner";
import { joinList, plural } from "@/lib/text";
import { formatPrice, formatQuantity } from "@/lib/units";

interface GroceriesViewProps {
  list: GroceryList;
  mealCount: number;
  onOpenLine: (line: ListLine) => void;
  onAddToCart: () => void;
}

function recipeShortTitle(id: string) {
  return recipeById.get(id)?.title ?? id;
}

function LineRow({ line, onOpen }: { line: ListLine; onOpen: () => void }) {
  const unit = line.ingredient.unit;
  const pack = line.packages?.[0];
  const packCount = line.packages?.reduce((s, p) => s + p.count, 0) ?? 0;

  let detail: React.ReactNode;
  if (!line.packages) {
    detail = (
      <div className="row-sub">
        {formatQuantity(line.toBuy, unit)} needed · <span className="warning">No product yet</span>
      </div>
    );
  } else {
    detail = (
      <div className="row-sub">
        {packCount > 1 ? `${packCount} × ` : ""}
        {pack?.option.product_name}
      </div>
    );
  }

  const usedBy = line.restock ? "Restocking" : `For ${joinList(line.usedBy.map(recipeShortTitle), 2)}`;

  return (
    <button type="button" className="row" onClick={onOpen} style={{ alignItems: "flex-start" }}>
      <div className="row-main">
        <div className="row-title">{line.ingredient.name}</div>
        {detail}
        <div className="row-meta">{usedBy}</div>
        {(line.wasteRisk || line.bulkSaving || line.fromPantry > 0) && (
          <div className="meta-line" style={{ marginTop: 6, rowGap: 6 }}>
            {line.wasteRisk && <span className="pill warning">{formatQuantity(line.leftover, unit)} left over</span>}
            {line.bulkSaving != null && <span className="pill">Bulk pack saves {formatPrice(line.bulkSaving)}</span>}
            {line.fromPantry > 0 && <span className="pill neutral">{formatQuantity(line.fromPantry, unit)} from pantry</span>}
          </div>
        )}
      </div>
      {line.cost != null && <span className="row-value num t-subhead" style={{ paddingTop: 1 }}>{formatPrice(line.cost)}</span>}
      <ChevronRight size={18} className="chevron" aria-hidden style={{ marginTop: 2 }} />
    </button>
  );
}

export function GroceriesView({ list, mealCount, onOpenLine, onAddToCart }: GroceriesViewProps) {
  const mapped = list.toBuy.filter((l) => l.packages);
  const itemCount = mapped.reduce((s, l) => s + (l.packages ?? []).reduce((n, p) => n + p.count, 0), 0);
  const unmapped = list.toBuy.filter((l) => !l.packages);
  const priced = list.unmappedCount === 0 && list.unpricedCount === 0;

  const byCategory = CATEGORY_ORDER.map((cat) => ({
    cat,
    lines: list.toBuy.filter((l) => l.ingredient.category === cat && l.packages),
  })).filter((g) => g.lines.length > 0);

  if (mealCount === 0) {
    return (
      <div className="screen">
        <NavBar title="Groceries" large />
        <div className="empty">
          <ShoppingCart size={40} strokeWidth={1.5} aria-hidden />
          <p className="t-title3">No groceries yet</p>
          <p className="t-subhead secondary">Pick dinners on the Menu tab and their ingredients show up here, combined.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen has-action-bar">
      <NavBar title="Groceries" large />
      <div className="content">
        <p className="inset t-subhead secondary num" style={{ marginBottom: 20 }}>
          {plural(mealCount, "dinner")} · {plural(list.toBuy.length, "ingredient")}
          {list.estimatedTotal > 0 && <> · {priced ? "" : "at least "}{formatPrice(list.estimatedTotal)}</>}
        </p>

        {unmapped.length > 0 && (
          <section className="section" aria-labelledby="needs-product">
            <h2 className="section-header" id="needs-product">Choose a product</h2>
            <div className="group">
              {unmapped.map((l) => (
                <LineRow key={l.ingredient.id} line={l} onOpen={() => onOpenLine(l)} />
              ))}
            </div>
            <p className="section-footer">You pick each product once. After that, it’s added to the cart automatically.</p>
          </section>
        )}

        {byCategory.map(({ cat, lines }) => (
          <section className="section" key={cat} aria-labelledby={`cat-${cat}`}>
            <h2 className="section-header" id={`cat-${cat}`}>{CATEGORY_LABELS[cat]}</h2>
            <div className="group">
              {lines.map((l) => (
                <LineRow key={l.ingredient.id} line={l} onOpen={() => onOpenLine(l)} />
              ))}
            </div>
          </section>
        ))}

        {list.covered.length > 0 && (
          <section className="section" aria-labelledby="covered">
            <h2 className="section-header" id="covered">Already in your kitchen</h2>
            <div className="group">
              {list.covered.map((l) => (
                <button type="button" className="row" key={l.ingredient.id} onClick={() => onOpenLine(l)}>
                  <div className="row-main">
                    <div className="row-title">{l.ingredient.name}</div>
                    <div className="row-meta">For {joinList(l.usedBy.map(recipeShortTitle), 2)}</div>
                  </div>
                  <span className="row-value num t-subhead">{formatQuantity(l.needed, l.ingredient.unit)}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {list.staples.length > 0 && (
          <section className="section" aria-labelledby="staples">
            <h2 className="section-header" id="staples">Staples you should have</h2>
            <div className="group">
              <div className="row">
                <p className="t-subhead secondary">
                  {list.staples.map((l) => l.ingredient.name.toLowerCase()).join(", ")}
                </p>
              </div>
            </div>
            <p className="section-footer">Running low on one? Mark it in Kitchen and it’s added to the next order.</p>
          </section>
        )}
      </div>

      <div className="action-bar">
        <div className="action-bar-inner">
          <button type="button" className="button filled" onClick={onAddToCart} disabled={itemCount === 0}>
            <ShoppingCart size={20} aria-hidden />
            Add {plural(itemCount, "item")} to Walmart cart
          </button>
        </div>
      </div>
    </div>
  );
}
