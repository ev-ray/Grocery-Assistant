"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { ProductSheet } from "@/components/ProductSheet";
import { Sheet } from "@/components/Sheet";
import { cartItems, type ListLine } from "@/lib/planner";
import { plural } from "@/lib/text";
import { lookupWalmart, useWalmartConfigured } from "@/lib/walmart/client";
import { walmartCartUrl } from "@/lib/walmart/links";
import { GroceriesView } from "@/views/GroceriesView";

const STALE_MS = 12 * 60 * 60 * 1000;

export default function GroceriesPage() {
  const { list, nextPlan, products, updateProducts, placeOrder } = useApp();
  const configured = useWalmartConfigured();
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const refreshed = useRef(false);

  const recipeIds = useMemo(() => nextPlan?.meals.map((m) => m.recipe_id) ?? [], [nextPlan]);
  const items = useMemo(() => cartItems(list), [list]);
  const cartUrl = useMemo(() => walmartCartUrl(items), [items]);

  // Look up the latest price and stock for products on this list, at most every 12 hours.
  useEffect(() => {
    if (!configured || refreshed.current) return;
    const ids = new Set(list.toBuy.flatMap((l) => l.packages?.map((p) => p.option.walmart_item_id) ?? []));
    const stale = products.filter(
      (p) => ids.has(p.walmart_item_id) && (!p.last_checked_at || Date.now() - Date.parse(p.last_checked_at) > STALE_MS),
    );
    if (stale.length === 0) return;
    refreshed.current = true;
    lookupWalmart([...new Set(stale.map((p) => p.walmart_item_id))])
      .then((found) => {
        const byId = new Map(found.map((f) => [f.itemId, f]));
        const now = new Date().toISOString();
        return updateProducts(
          stale.map((p) => {
            const f = byId.get(p.walmart_item_id);
            return f
              ? { ...p, price: f.salePrice ?? p.price, in_stock: f.inStock ?? p.in_stock, image_url: f.image ?? p.image_url, last_checked_at: now }
              : { ...p, last_checked_at: now };
          }),
        );
      })
      .catch(() => {});
  }, [configured, list, products, updateProducts]);

  // Look the line up fresh each render so the sheet reflects edits made inside it.
  const openLine: ListLine | null =
    openId == null ? null : [...list.toBuy, ...list.covered, ...list.staples].find((l) => l.ingredient.id === openId) ?? null;

  const itemCount = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <>
      <GroceriesView
        list={list}
        recipeIds={recipeIds}
        onOpenLine={(l) => setOpenId(l.ingredient.id)}
        cartUrl={cartUrl}
        onCartOpened={() => setTimeout(() => setConfirming(true), 600)}
      />
      <ProductSheet line={openLine} onClose={() => setOpenId(null)} />
      <Sheet open={confirming} onClose={() => setConfirming(false)} title="Finish in Walmart">
        <div className="section">
          <p className="t-body" style={{ padding: "0 6px" }}>
            {plural(itemCount, "item")} should be in your Walmart cart. Pick a pickup time and check out there.
          </p>
          <p className="t-subhead secondary" style={{ padding: "0 6px", marginTop: 10 }}>
            Once you’ve ordered, mark it here. These dinners move to This Week, and anything left over is added to Kitchen.
            {list.unmappedCount > 0 && ` ${plural(list.unmappedCount, "ingredient")} without a product still need adding by hand.`}
          </p>
        </div>
        <button
          type="button"
          className="capsule block glass tinted"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            await placeOrder();
            setSaving(false);
            setConfirming(false);
          }}
        >
          {saving ? "Saving…" : "I placed the order"}
        </button>
        <a className="capsule block glass" style={{ marginTop: 12 }} href={cartUrl} target="_blank" rel="noopener noreferrer">
          Open the cart again
        </a>
      </Sheet>
    </>
  );
}
