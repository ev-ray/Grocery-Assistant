"use client";

import { ChevronRight, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { NavBar } from "@/components/NavBar";
import { ProductSheet } from "@/components/ProductSheet";
import { ingredients } from "@/lib/catalog";
import type { Ingredient } from "@/lib/types";
import { formatPrice, formatQuantity } from "@/lib/units";

export default function ProductsPage() {
  const { products } = useApp();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Ingredient | null>(null);

  const { chosen, notChosen } = useMemo(() => {
    const term = q.trim().toLowerCase();
    const matches = ingredients
      .filter((i) => !i.staple || products.some((p) => p.ingredient_id === i.id))
      .filter((i) => !term || i.name.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      chosen: matches.filter((i) => products.some((p) => p.ingredient_id === i.id)),
      notChosen: matches.filter((i) => !products.some((p) => p.ingredient_id === i.id)),
    };
  }, [q, products]);

  return (
    <div className="screen">
      <NavBar title="Walmart products" back={{ href: "/kitchen", label: "Kitchen" }} />
      <div className="content">
        <div className="inset" style={{ marginBottom: 20 }}>
          <label className="search-field">
            <Search size={18} aria-hidden />
            <input id="products-search" type="search" placeholder="Search ingredients" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ingredients" />
          </label>
        </div>
        {chosen.length > 0 && (
          <section className="section" aria-labelledby="chosen">
            <h2 className="section-label" id="chosen">Chosen</h2>
            <div className="card">
              {chosen.map((i) => {
                const opts = products.filter((p) => p.ingredient_id === i.id);
                const first = opts[0];
                return (
                  <button type="button" className="row" key={i.id} onClick={() => setOpen(i)}>
                    <div className="row-main">
                      <div className="row-title">{i.name}</div>
                      <div className="row-meta num">
                        {opts.length > 1
                          ? `${opts.length} sizes`
                          : `${first.product_name} · ${formatQuantity(first.package_size, i.unit)}${first.price != null ? ` · ${formatPrice(first.price)}` : ""}`}
                      </div>
                    </div>
                    <ChevronRight size={18} className="chevron" aria-hidden />
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {notChosen.length > 0 && (
          <section className="section" aria-labelledby="not-chosen">
            <h2 className="section-label" id="not-chosen">Not chosen yet</h2>
            <div className="card">
              {notChosen.map((i) => (
                <button type="button" className="row" key={i.id} onClick={() => setOpen(i)}>
                  <div className="row-main row-title">{i.name}</div>
                  <ChevronRight size={18} className="chevron" aria-hidden />
                </button>
              ))}
            </div>
            <p className="section-foot">You can also choose these from the grocery list as they come up.</p>
          </section>
        )}
      </div>
      <ProductSheet line={null} ingredient={open} fromList={false} onClose={() => setOpen(null)} />
    </div>
  );
}
