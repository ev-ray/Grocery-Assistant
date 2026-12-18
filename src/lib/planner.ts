import { getIngredient, isPerishable, recipeById } from "./catalog";
import type { Ingredient, PantryItem, ProductOption, Recipe } from "./types";

/*
 * The planner turns a set of picked recipes into one grocery list:
 * 1. Add up every ingredient across the recipes.
 * 2. Take what's already in the pantry (unexpired leftovers) off the top.
 * 3. Round what's left up to real Walmart packages, choosing between pack sizes.
 * 4. Report what will be left over, and whether it's likely to go to waste.
 */

export interface PackageChoice {
  option: ProductOption;
  count: number;
}

export interface ListLine {
  ingredient: Ingredient;
  /** Total needed across the picked recipes, in the ingredient's unit. */
  needed: number;
  /** Covered by unexpired pantry stock. */
  fromPantry: number;
  /** needed - fromPantry. */
  toBuy: number;
  usedBy: string[];
  /** null when no Walmart product has been chosen yet. */
  packages: PackageChoice[] | null;
  purchased: number;
  leftover: number;
  cost: number | null;
  /** A perishable will have a meaningful amount left with no planned use. */
  wasteRisk: boolean;
  /** Set when a bigger pack was chosen because it's cheaper per unit and keeps. */
  bulkSaving: number | null;
  /** Staple flagged low or out, bought to restock. */
  restock: boolean;
}

export interface GroceryList {
  /** Lines to buy, mapped or not. */
  toBuy: ListLine[];
  /** Fully covered by the pantry. */
  covered: ListLine[];
  /** Staples the recipes use that are assumed on hand. */
  staples: ListLine[];
  estimatedTotal: number;
  /** Lines with no Walmart product chosen yet. */
  unmappedCount: number;
  /** Lines missing a price, so the total is incomplete. */
  unpricedCount: number;
}

export interface PlannerInput {
  recipeIds: string[];
  pantry: PantryItem[];
  products: ProductOption[];
  today?: Date;
  /** Ingredients the user marked "already have" for this list only. */
  skip?: Set<string>;
}

const EPS = 1e-6;

function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function usablePantryQuantity(item: PantryItem | undefined, today: Date): number {
  if (!item || item.quantity == null || item.quantity <= 0) return 0;
  if (item.expires_on && item.expires_on < isoDay(today)) return 0;
  return item.quantity;
}

export function sumIngredients(recipeIds: string[]): Map<string, { quantity: number; usedBy: string[] }> {
  const totals = new Map<string, { quantity: number; usedBy: string[] }>();
  for (const id of recipeIds) {
    const recipe = recipeById.get(id);
    if (!recipe) continue;
    for (const line of recipe.ingredients) {
      const entry = totals.get(line.ingredientId) ?? { quantity: 0, usedBy: [] };
      entry.quantity += line.quantity;
      if (!entry.usedBy.includes(id)) entry.usedBy.push(id);
      totals.set(line.ingredientId, entry);
    }
  }
  return totals;
}

/**
 * Pick how many of each pack size to buy.
 *
 * With prices: minimise what you pay, but count leftovers of food that keeps
 * (frozen, pantry) at most of their value, since next week's plan will use them.
 * Leftovers of perishables get no credit, so small packs win for those.
 * Without prices: buy the least excess.
 */
export function choosePackages(
  amount: number,
  options: ProductOption[],
  ingredient: Ingredient,
): { packages: PackageChoice[]; purchased: number; cost: number | null; bulkSaving: number | null } | null {
  const usable = options.filter((o) => o.in_stock !== false && o.package_size > 0);
  if (usable.length === 0) return null;
  if (amount <= EPS) return { packages: [], purchased: 0, cost: 0, bulkSaving: null };

  const sorted = [...usable].sort((a, b) => a.package_size - b.package_size).slice(0, 3);
  const allPriced = sorted.every((o) => o.price != null);
  const keeps = !isPerishable(ingredient);
  const unitPrices = allPriced ? sorted.map((o) => o.price! / o.package_size) : [];
  const cheapestUnit = allPriced ? Math.min(...unitPrices) : 0;

  const bounds = sorted.map((o) => Math.ceil(amount / o.package_size + EPS));
  let best: { counts: number[]; score: number; purchased: number; cost: number | null } | null = null;

  const counts = new Array(sorted.length).fill(0);
  const visit = (i: number) => {
    if (i === sorted.length) {
      const purchased = counts.reduce((s, c, j) => s + c * sorted[j].package_size, 0);
      if (purchased + EPS < amount) return;
      const packs = counts.reduce((s, c) => s + c, 0);
      const excess = purchased - amount;
      let score: number;
      let cost: number | null = null;
      if (allPriced) {
        const total = counts.reduce((s, c, j) => s + c * sorted[j].price!, 0);
        const credit = keeps ? excess * cheapestUnit * 0.85 : 0;
        score = total - credit + packs * 0.01;
        cost = total;
      } else {
        score = excess / amount + packs * 0.01;
      }
      if (!best || score < best.score - EPS) best = { counts: [...counts], score, purchased, cost };
      return;
    }
    for (let c = 0; c <= bounds[i]; c++) {
      counts[i] = c;
      visit(i + 1);
    }
    counts[i] = 0;
  };
  visit(0);
  if (!best) return null;
  const chosen = best as { counts: number[]; purchased: number; cost: number | null };

  const packages = chosen.counts
    .map((count, j) => ({ option: sorted[j], count }))
    .filter((p) => p.count > 0);

  // How much cheaper per unit the chosen pack is than the smallest pack.
  let bulkSaving: number | null = null;
  if (allPriced && packages.length > 0 && keeps) {
    const smallestUnit = unitPrices[0];
    const chosenUnit = chosen.cost! / chosen.purchased;
    const saving = (smallestUnit - chosenUnit) * chosen.purchased;
    if (packages.some((p) => p.option !== sorted[0]) && saving > 0.25) bulkSaving = saving;
  }

  return { packages, purchased: chosen.purchased, cost: chosen.cost, bulkSaving };
}

function smallestOption(options: ProductOption[]): ProductOption | null {
  const usable = options.filter((o) => o.in_stock !== false);
  if (usable.length === 0) return null;
  return usable.reduce((a, b) => (a.package_size <= b.package_size ? a : b));
}

export function buildGroceryList(input: PlannerInput): GroceryList {
  const today = input.today ?? new Date();
  const totals = sumIngredients(input.recipeIds);
  const pantryById = new Map(input.pantry.map((p) => [p.ingredient_id, p]));
  const optionsById = new Map<string, ProductOption[]>();
  for (const p of input.products) {
    const list = optionsById.get(p.ingredient_id) ?? [];
    list.push(p);
    optionsById.set(p.ingredient_id, list);
  }

  const toBuy: ListLine[] = [];
  const covered: ListLine[] = [];
  const staples: ListLine[] = [];

  const ids = new Set(totals.keys());
  // Staples marked low or out get restocked even if this week's recipes don't use them.
  for (const p of input.pantry) {
    const ing = safeIngredient(p.ingredient_id);
    if (ing?.staple && p.status !== "have") ids.add(p.ingredient_id);
  }

  for (const id of ids) {
    const ingredient = safeIngredient(id);
    if (!ingredient) continue;
    const total = totals.get(id) ?? { quantity: 0, usedBy: [] };
    const pantryItem = pantryById.get(id);
    const options = optionsById.get(id) ?? [];

    const base: ListLine = {
      ingredient,
      needed: total.quantity,
      fromPantry: 0,
      toBuy: 0,
      usedBy: total.usedBy,
      packages: null,
      purchased: 0,
      leftover: 0,
      cost: null,
      wasteRisk: false,
      bulkSaving: null,
      restock: false,
    };

    if (ingredient.staple) {
      const status = pantryItem?.status ?? "have";
      if (status === "have" || input.skip?.has(id)) {
        staples.push(base);
        continue;
      }
      // Restock one package (or enough for this week, whichever is more).
      const smallest = smallestOption(options);
      const amount = Math.max(total.quantity, smallest?.package_size ?? total.quantity);
      const choice = choosePackages(amount, options, ingredient);
      toBuy.push({
        ...base,
        toBuy: amount,
        restock: true,
        packages: choice?.packages ?? null,
        purchased: choice?.purchased ?? 0,
        cost: choice?.cost ?? null,
        leftover: choice ? Math.max(0, choice.purchased - total.quantity) : 0,
      });
      continue;
    }

    if (input.skip?.has(id)) {
      covered.push({ ...base, fromPantry: total.quantity });
      continue;
    }

    const inPantry = usablePantryQuantity(pantryItem, today);
    const fromPantry = Math.min(inPantry, total.quantity);
    const need = Math.max(0, total.quantity - fromPantry);
    if (need <= EPS) {
      covered.push({ ...base, fromPantry, leftover: inPantry - fromPantry });
      continue;
    }

    const choice = choosePackages(need, options, ingredient);
    const leftover = choice ? choice.purchased - need : 0;
    const packSize = choice?.packages[0]?.option.package_size ?? 0;
    const wasteRisk =
      !!choice && isPerishable(ingredient) && leftover > EPS && leftover >= packSize * 0.25;

    toBuy.push({
      ...base,
      fromPantry,
      toBuy: need,
      packages: choice?.packages ?? null,
      purchased: choice?.purchased ?? 0,
      leftover,
      cost: choice?.cost ?? null,
      wasteRisk,
      bulkSaving: choice?.bulkSaving ?? null,
    });
  }

  const estimatedTotal = toBuy.reduce((s, l) => s + (l.cost ?? 0), 0);
  return {
    toBuy,
    covered,
    staples,
    estimatedTotal,
    unmappedCount: toBuy.filter((l) => l.packages === null).length,
    unpricedCount: toBuy.filter((l) => l.packages !== null && l.cost === null).length,
  };
}

function safeIngredient(id: string): Ingredient | null {
  try {
    return getIngredient(id);
  } catch {
    return null;
  }
}

/** Items and counts for the Walmart add-to-cart link. */
export function cartItems(list: GroceryList): { itemId: string; quantity: number }[] {
  const byItem = new Map<string, number>();
  for (const line of list.toBuy) {
    for (const p of line.packages ?? []) {
      byItem.set(p.option.walmart_item_id, (byItem.get(p.option.walmart_item_id) ?? 0) + p.count);
    }
  }
  return [...byItem].map(([itemId, quantity]) => ({ itemId, quantity }));
}

/**
 * Pantry after the order is placed and this week's meals are cooked:
 * pantry stock used by the recipes comes off, package leftovers go on.
 */
export function pantryAfterOrder(list: GroceryList, pantry: PantryItem[], today = new Date()): PantryItem[] {
  const pantryById = new Map(pantry.map((p) => [p.ingredient_id, p]));
  const updates: PantryItem[] = [];
  const addDays = (days: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return isoDay(d);
  };

  for (const line of [...list.toBuy, ...list.covered]) {
    const id = line.ingredient.id;
    const current = pantryById.get(id);
    if (line.ingredient.staple) {
      if (line.restock) updates.push({ ingredient_id: id, quantity: null, status: "have", expires_on: null });
      continue;
    }
    const before = usablePantryQuantity(current, today);
    const after = Math.max(0, before - line.fromPantry) + line.leftover;
    const gotFresh = line.leftover > EPS && line.purchased > EPS;
    updates.push({
      ingredient_id: id,
      quantity: Math.round(after * 100) / 100,
      status: after > EPS ? "have" : "out",
      expires_on: gotFresh ? addDays(line.ingredient.shelfLifeDays) : current?.expires_on ?? null,
    });
  }
  return updates;
}

export interface Suggestion {
  recipe: Recipe;
  score: number;
  /** Ingredients this recipe would use up from leftovers or the pantry. */
  usesUp: Ingredient[];
  /** Perishables this recipe would add that nothing else in the plan uses. */
  newPerishables: Ingredient[];
  /** Extra cost of adding it, when every product involved has a price. */
  addedCost: number | null;
}

/**
 * Rank recipes not in the plan by how well they fit it: recipes that finish
 * off leftovers rank up, recipes that open new perishables rank down.
 * Ratings and recent cooking nudge the order.
 */
export function rankSuggestions(
  input: PlannerInput,
  options: { averageStars?: Map<string, number>; recentlyCooked?: Set<string> } = {},
): Suggestion[] {
  const today = input.today ?? new Date();
  const base = buildGroceryList(input);
  const planned = new Set(input.recipeIds);

  // Spare stock after this plan: package leftovers plus pantry not used by it.
  const spare = new Map<string, number>();
  for (const line of [...base.toBuy, ...base.covered]) {
    if (line.leftover > EPS) spare.set(line.ingredient.id, line.leftover);
  }
  const pantryById = new Map(input.pantry.map((p) => [p.ingredient_id, p]));
  const plannedTotals = sumIngredients(input.recipeIds);
  for (const p of input.pantry) {
    if (!spare.has(p.ingredient_id) && !plannedTotals.has(p.ingredient_id)) {
      const q = usablePantryQuantity(p, today);
      if (q > EPS) spare.set(p.ingredient_id, q);
    }
  }
  const inPlan = new Set([...base.toBuy, ...base.covered].map((l) => l.ingredient.id));

  const results: Suggestion[] = [];
  for (const recipe of recipeById.values()) {
    if (planned.has(recipe.id)) continue;
    const usesUp: Ingredient[] = [];
    const newPerishables: Ingredient[] = [];
    let score = 0;

    for (const line of recipe.ingredients) {
      const ing = safeIngredient(line.ingredientId);
      if (!ing || ing.staple) continue;
      const left = spare.get(ing.id) ?? 0;
      const perishable = isPerishable(ing);
      if (left > EPS) {
        usesUp.push(ing);
        const share = Math.min(1, left / line.quantity);
        score += (perishable ? 3 : 1) * share;
      } else if (inPlan.has(ing.id)) {
        score += perishable ? 1 : 0.3;
      } else if (perishable && !pantryById.has(ing.id)) {
        newPerishables.push(ing);
        score -= 1.5;
      }
    }

    const stars = options.averageStars?.get(recipe.id);
    if (stars != null) score += (stars - 3) * 1.2;
    if (options.recentlyCooked?.has(recipe.id)) score -= 4;
    score -= recipe.activeMinutes / 30;

    let addedCost: number | null = null;
    if (base.unmappedCount === 0 && base.unpricedCount === 0) {
      const withRecipe = buildGroceryList({ ...input, recipeIds: [...input.recipeIds, recipe.id] });
      if (withRecipe.unmappedCount === 0 && withRecipe.unpricedCount === 0) {
        addedCost = withRecipe.estimatedTotal - base.estimatedTotal;
      }
    }

    results.push({ recipe, score, usesUp, newPerishables, addedCost });
  }
  return results.sort((a, b) => b.score - a.score);
}

/** Pick recipes one at a time, each time taking the best fit for what's already picked. */
export function fillWeek(
  input: PlannerInput,
  target: number,
  options: Parameters<typeof rankSuggestions>[1] = {},
): string[] {
  const picked = [...input.recipeIds];
  while (picked.length < target) {
    const [best] = rankSuggestions({ ...input, recipeIds: picked }, options);
    if (!best) break;
    picked.push(best.recipe.id);
  }
  return picked;
}
