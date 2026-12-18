import { describe, expect, it } from "vitest";
import { buildGroceryList, cartItems, choosePackages, fillWeek, pantryAfterOrder, rankSuggestions } from "../src/lib/planner";
import { getIngredient, recipes } from "../src/lib/catalog";
import { formatQuantity } from "../src/lib/units";
import { guessPackageSize, parseWalmartItemId, walmartCartUrl } from "../src/lib/walmart/links";
import type { ProductOption } from "../src/lib/types";

const opt = (ingredient_id: string, id: string, size: number, price: number | null): ProductOption => ({
  ingredient_id, walmart_item_id: id, product_name: id, package_size: size, price,
  image_url: null, product_url: null, in_stock: true, last_checked_at: null,
});

describe("choosePackages", () => {
  it("buys the smallest pack that covers a perishable", () => {
    const cilantro = getIngredient("cilantro");
    const r = choosePackages(0.5, [opt("cilantro", "a", 1, 0.78)], cilantro)!;
    expect(r.packages).toEqual([{ option: expect.objectContaining({ walmart_item_id: "a" }), count: 1 }]);
    expect(r.purchased).toBe(1);
  });

  it("prefers a cheaper-per-unit bulk pack for food that keeps", () => {
    const rice = getIngredient("jasmine-rice"); // staple, keeps
    const small = opt("jasmine-rice", "small", 4, 3.0);   // $0.75/cup
    const big = opt("jasmine-rice", "big", 12, 6.0);      // $0.50/cup
    const r = choosePackages(3, [small, big], rice)!;
    expect(r.packages[0].option.walmart_item_id).toBe("big");
    expect(r.bulkSaving).toBeGreaterThan(0);
  });

  it("does not choose bulk for perishables just because it's cheaper per unit", () => {
    const spinach = getIngredient("spinach");
    const small = opt("spinach", "small", 5, 2.5);
    const big = opt("spinach", "big", 16, 5.0);
    const r = choosePackages(4, [small, big], spinach)!;
    expect(r.packages[0].option.walmart_item_id).toBe("small");
  });

  it("combines packs when needed", () => {
    const chicken = getIngredient("chicken-thigh");
    const r = choosePackages(28, [opt("chicken-thigh", "a", 16, 5), opt("chicken-thigh", "b", 40, 11)], chicken)!;
    expect(r.purchased).toBeGreaterThanOrEqual(28);
  });

  it("skips out-of-stock options", () => {
    const chicken = getIngredient("chicken-thigh");
    const out = { ...opt("chicken-thigh", "x", 16, 1), in_stock: false };
    const r = choosePackages(12, [out, opt("chicken-thigh", "y", 24, 8)], chicken)!;
    expect(r.packages[0].option.walmart_item_id).toBe("y");
  });
});

describe("buildGroceryList", () => {
  const two = recipes.filter((r) => r.ingredients.some((i) => i.ingredientId === "cilantro")).slice(0, 2);

  it("adds up shared ingredients across recipes", () => {
    const list = buildGroceryList({ recipeIds: two.map((r) => r.id), pantry: [], products: [] });
    const cil = list.toBuy.find((l) => l.ingredient.id === "cilantro")!;
    expect(cil.usedBy).toHaveLength(2);
    const expected = two.flatMap((r) => r.ingredients).filter((i) => i.ingredientId === "cilantro").reduce((s, i) => s + i.quantity, 0);
    expect(cil.needed).toBeCloseTo(expected);
    expect(list.unmappedCount).toBe(list.toBuy.length);
  });

  it("uses unexpired pantry stock and ignores expired", () => {
    const id = two[0].id;
    const fresh = buildGroceryList({ recipeIds: [id], pantry: [{ ingredient_id: "cilantro", quantity: 5, status: "have", expires_on: "2999-01-01" }], products: [], today: new Date("2026-12-18") });
    expect(fresh.covered.some((l) => l.ingredient.id === "cilantro")).toBe(true);
    const stale = buildGroceryList({ recipeIds: [id], pantry: [{ ingredient_id: "cilantro", quantity: 5, status: "have", expires_on: "2026-01-01" }], products: [], today: new Date("2026-12-18") });
    expect(stale.toBuy.some((l) => l.ingredient.id === "cilantro")).toBe(true);
  });

  it("lists staples as assumed on hand, and restocks ones marked out", () => {
    const r = recipes.find((x) => x.ingredients.some((i) => i.ingredientId === "olive-oil"))!;
    const a = buildGroceryList({ recipeIds: [r.id], pantry: [], products: [] });
    expect(a.staples.some((l) => l.ingredient.id === "olive-oil")).toBe(true);
    const b = buildGroceryList({ recipeIds: [], pantry: [{ ingredient_id: "olive-oil", quantity: null, status: "out", expires_on: null }], products: [opt("olive-oil", "oil", 34, 6)] });
    expect(b.toBuy[0].restock).toBe(true);
    expect(cartItems(b)).toEqual([{ itemId: "oil", quantity: 1 }]);
  });

  it("flags perishable leftovers and carries them into the pantry", () => {
    const id = two[0].id;
    const list = buildGroceryList({ recipeIds: [id], pantry: [], products: [opt("cilantro", "c", 1, 0.78)], today: new Date("2026-12-18") });
    const line = list.toBuy.find((l) => l.ingredient.id === "cilantro")!;
    expect(line.leftover).toBeGreaterThan(0);
    const after = pantryAfterOrder(list, [], new Date("2026-12-18"));
    const c = after.find((p) => p.ingredient_id === "cilantro")!;
    expect(c.quantity).toBeCloseTo(line.leftover);
    expect(c.expires_on).toBe("2026-12-23");
  });
});

describe("suggestions", () => {
  it("ranks recipes that reuse leftovers above ones that don't", () => {
    const first = recipes.find((r) => r.id.includes("burrito"))!;
    const ranked = rankSuggestions({ recipeIds: [first.id], pantry: [], products: [] });
    expect(ranked.length).toBe(recipes.length - 1);
    expect(ranked[0].usesUp.length + ranked[0].score).toBeGreaterThan(ranked[ranked.length - 1].score);
  });

  it("fills a week without repeats", () => {
    const week = fillWeek({ recipeIds: [], pantry: [], products: [] }, 5);
    expect(new Set(week).size).toBe(5);
  });
});

describe("walmart links and units", () => {
  it("parses item IDs", () => {
    expect(parseWalmartItemId("https://www.walmart.com/ip/Great-Value-Chicken/123456789?athbdg=L1600")).toBe("123456789");
    expect(parseWalmartItemId("https://www.walmart.com/ip/987654321")).toBe("987654321");
    expect(parseWalmartItemId("55555555")).toBe("55555555");
    expect(parseWalmartItemId("not a link")).toBeNull();
  });
  it("builds a cart link", () => {
    expect(walmartCartUrl([{ itemId: "1", quantity: 2 }, { itemId: "2", quantity: 1 }])).toBe("https://affil.walmart.com/cart/addToCart?items=1|2,2|1");
  });
  it("guesses sizes", () => {
    expect(guessPackageSize("Chicken Thighs, 2.5 lb", "oz")).toBe(40);
    expect(guessPackageSize("Limes, 12 count", "each")).toBe(12);
  });
  it("formats quantities", () => {
    expect(formatQuantity(24, "oz")).toBe("1½ lb");
    expect(formatQuantity(0.5, "bunch")).toBe("½ bunch");
    expect(formatQuantity(3, "clove")).toBe("3 cloves");
  });
});
