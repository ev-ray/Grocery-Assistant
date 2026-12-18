import ingredientsJson from "../../data/ingredients.json";
import recipesJson from "../../data/recipes.json";
import type { Ingredient, Recipe } from "./types";

export const ingredients = ingredientsJson as Ingredient[];
export const recipes = recipesJson as Recipe[];

export const ingredientById = new Map(ingredients.map((i) => [i.id, i]));
export const recipeById = new Map(recipes.map((r) => [r.id, r]));

export function getIngredient(id: string): Ingredient {
  const found = ingredientById.get(id);
  if (!found) throw new Error(`Unknown ingredient: ${id}`);
  return found;
}

/** Perishable enough that unused package contents are likely wasted. */
export function isPerishable(ingredient: Ingredient): boolean {
  return !ingredient.staple && ingredient.shelfLifeDays < 30;
}

export const CATEGORY_LABELS: Record<Ingredient["category"], string> = {
  produce: "Produce",
  meat: "Meat and seafood",
  dairy: "Dairy and eggs",
  bakery: "Bakery",
  frozen: "Frozen",
  pantry: "Pantry",
  spice: "Spices",
};

/** Roughly the order you walk a Walmart store for pickup lists. */
export const CATEGORY_ORDER: Ingredient["category"][] = [
  "produce",
  "meat",
  "dairy",
  "bakery",
  "frozen",
  "pantry",
  "spice",
];
