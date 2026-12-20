"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useApp } from "./AppProvider";
import { Sheet } from "./Sheet";
import { recipeById } from "@/lib/catalog";
import type { ListLine } from "@/lib/planner";
import { joinList } from "@/lib/text";
import type { Ingredient, ProductOption } from "@/lib/types";
import { formatPrice, formatQuantity } from "@/lib/units";
import { searchWalmart, useWalmartConfigured, type WalmartItem } from "@/lib/walmart/client";
import { guessPackageSize, parseWalmartItemId, walmartProductUrl } from "@/lib/walmart/links";

const UNIT_LABEL: Record<string, string> = { each: "count", oz: "oz", clove: "cloves", stalk: "stalks", bunch: "bunches", can: "cans", slice: "slices", cup: "cups", tbsp: "tbsp", tsp: "tsp", inch: "inches" };

interface ProductSheetProps {
  line: ListLine | null;
  /** Show line context and the "already have it" switch. Off when editing from Kitchen. */
  fromList?: boolean;
  ingredient?: Ingredient | null;
  onClose: () => void;
}

export function ProductSheet({ line, ingredient: ingredientProp, fromList = true, onClose }: ProductSheetProps) {
  const ingredient = line?.ingredient ?? ingredientProp ?? null;
  return (
    <Sheet open={!!ingredient} onClose={onClose} title={ingredient?.name ?? ""}>
      {ingredient && <ProductEditor key={ingredient.id} ingredient={ingredient} line={fromList ? line : null} />}
    </Sheet>
  );
}

function ProductEditor({ ingredient, line }: { ingredient: Ingredient; line: ListLine | null }) {
  const { products, saveProduct, removeProduct, skip, toggleSkip } = useApp();
  const configured = useWalmartConfigured();
  const options = products.filter((p) => p.ingredient_id === ingredient.id);
  const unit = UNIT_LABEL[ingredient.unit] ?? ingredient.unit;

  const [adding, setAdding] = useState(options.length === 0);
  const [query, setQuery] = useState(ingredient.name);
  const [results, setResults] = useState<WalmartItem[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [link, setLink] = useState("");
  const [name, setName] = useState("");
  const [size, setSize] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  async function runSearch(q: string) {
    setSearching(true);
    setSearchError(null);
    try {
      setResults(await searchWalmart(q));
    } catch (e) {
      setSearchError(e instanceof Error ? e.message : "Search failed.");
    }
    setSearching(false);
  }

  useEffect(() => {
    if (configured && adding && results === null) runSearch(ingredient.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured, adding]);

  function choose(item: WalmartItem) {
    setLink(item.itemId);
    setName(item.name);
    setPrice(item.salePrice != null ? item.salePrice.toFixed(2) : "");
    setImage(item.image);
    const guess = guessPackageSize(`${item.name} ${item.size ?? ""}`, ingredient.unit);
    setSize(guess != null ? String(Math.round(guess * 100) / 100) : "");
    setResults(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const itemId = parseWalmartItemId(link);
    const pkg = parseFloat(size);
    if (!itemId) return setFormError("Paste a Walmart product link, or the number at the end of one.");
    if (!name.trim()) return setFormError("Add the product name so you recognize it in the list.");
    if (!(pkg > 0)) return setFormError(`Add how many ${unit} are in one package.`);
    const p = price.trim() ? parseFloat(price.replace(/[$,]/g, "")) : null;
    const option: ProductOption = {
      ingredient_id: ingredient.id,
      walmart_item_id: itemId,
      product_name: name.trim(),
      package_size: pkg,
      price: p != null && p >= 0 ? p : null,
      image_url: image,
      product_url: walmartProductUrl(itemId),
      in_stock: true,
      last_checked_at: configured ? new Date().toISOString() : null,
    };
    await saveProduct(option);
    setLink(""); setName(""); setSize(""); setPrice(""); setImage(null); setFormError(null);
    setAdding(false);
  }

  return (
    <div>
      {line && (
        <div className="section" style={{ marginBottom: 20 }}>
          <p className="t-subhead secondary" style={{ padding: "0 6px" }}>
            {line.restock
              ? "Restocking a staple you marked low or out."
              : `${formatQuantity(line.needed, ingredient.unit)} for ${joinList(line.usedBy.map((id) => recipeById.get(id)?.title ?? id), 3)}.`}
          </p>
          {!ingredient.staple && (
            <div className="card" style={{ marginTop: 12 }}>
              <label className="row" style={{ cursor: "pointer" }}>
                <div className="row-main">
                  <div className="row-title">Already have enough</div>
                  <div className="row-sub">Leave it off this order</div>
                </div>
                <input type="checkbox" id="skip-toggle" className="switch" checked={skip.has(ingredient.id)} onChange={() => toggleSkip(ingredient.id)} />
              </label>
            </div>
          )}
        </div>
      )}

      {options.length > 0 && (
        <section className="section">
          <h3 className="section-label">Walmart products</h3>
          <div className="card">
            {options.map((o) => (
              <div className="row" key={o.walmart_item_id}>
                <div className="row-main">
                  <div className="row-title">{o.product_name}</div>
                  <div className="row-sub num">
                    {formatQuantity(o.package_size, ingredient.unit)}
                    {o.price != null && ` · ${formatPrice(o.price)}`}
                    {o.in_stock === false && " · out of stock"}
                  </div>
                </div>
                <button type="button" className="t-subhead" style={{ color: "var(--danger)", minHeight: 44, padding: "0 4px" }} onClick={() => removeProduct(ingredient.id, o.walmart_item_id)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
          {!adding && (
            <button type="button" className="t-headline tint" style={{ minHeight: 44, padding: "0 6px" }} onClick={() => setAdding(true)}>
              Add another size
            </button>
          )}
          {options.length > 1 && <p className="section-foot">With more than one size, the app picks whichever costs less for what you need.</p>}
        </section>
      )}

      {adding && (
        <section className="section">
          {configured && (
            <>
              <h3 className="section-label">Search Walmart</h3>
              <form onSubmit={(e) => { e.preventDefault(); runSearch(query); }}>
                <label className="search-field">
                  <Search size={18} aria-hidden />
                  <input id="walmart-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search Walmart" />
                </label>
              </form>
              {searching && <p className="section-foot">Searching…</p>}
              {searchError && <p className="section-foot warning">{searchError}</p>}
              {results && results.length > 0 && (
                <div className="card" style={{ marginTop: 12 }}>
                  {results.map((item) => (
                    <button type="button" className="row" key={item.itemId} onClick={() => choose(item)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {item.image ? <img className="thumb" src={item.image} alt="" /> : <span className="thumb" />}
                      <div className="row-main">
                        <div className="t-subhead">{item.name}</div>
                        <div className="row-meta num">
                          {item.salePrice != null ? formatPrice(item.salePrice) : "No price"}
                          {item.inStock === false && " · out of stock"}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {results && results.length === 0 && <p className="section-foot">No matches. Try fewer words.</p>}
            </>
          )}

          <h3 className="section-label" style={{ marginTop: configured ? 22 : 0 }}>{configured ? "Product details" : "Add a Walmart product"}</h3>
          <form onSubmit={save}>
            <div className="card">
              <label className="field">
                <span style={{ width: 96, color: "var(--label-2)" }}>Link</span>
                <input id="product-link" inputMode="url" placeholder="walmart.com/ip/…" value={link} onChange={(e) => setLink(e.target.value)} />
              </label>
              <label className="field">
                <span style={{ width: 96, color: "var(--label-2)" }}>Name</span>
                <input id="product-name" placeholder="As it appears on Walmart" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="field">
                <span style={{ width: 96, color: "var(--label-2)" }}>Size</span>
                <input id="product-size" inputMode="decimal" placeholder="0" value={size} onChange={(e) => setSize(e.target.value)} />
                <span className="unit">{unit}</span>
              </label>
              <label className="field">
                <span style={{ width: 96, color: "var(--label-2)" }}>Price</span>
                <input id="product-price" inputMode="decimal" placeholder="Optional" value={price} onChange={(e) => setPrice(e.target.value)} />
              </label>
            </div>
            <p className="section-foot">
              {configured
                ? "Check the size. It’s how the app works out how many to buy."
                : `In the Walmart app, open the product, tap Share, then Copy. Size is how many ${unit} come in one package.`}
            </p>
            {formError && <p className="section-foot warning" role="alert">{formError}</p>}
            <button type="submit" className="capsule block glass tinted" style={{ marginTop: 16 }}>Save product</button>
          </form>
        </section>
      )}
    </div>
  );
}
