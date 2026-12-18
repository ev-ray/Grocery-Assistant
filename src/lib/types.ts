export type IngredientCategory =
  | "produce"
  | "meat"
  | "frozen"
  | "dairy"
  | "bakery"
  | "pantry"
  | "spice";

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  /** Every quantity for this ingredient, in recipes, pantry and package sizes, uses this unit. */
  unit: string;
  shelfLifeDays: number;
  /** Staples (oil, salt, spices) are assumed on hand unless marked low or out. */
  staple: boolean;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
  prep?: string;
}

export interface Recipe {
  id: string;
  title: string;
  subtitle: string;
  cuisine: string;
  tags: string[];
  activeMinutes: number;
  totalMinutes: number;
  servings: number;
  nutritionPerServing: { calories: number; protein: number; carbs: number; fat: number };
  source: { name: string; url: string };
  /** Dish photo served from /public. `from` names where it came from. */
  image?: { src: string; from: string; url: string };
  equipment: string[];
  ingredients: RecipeIngredient[];
  steps: { title: string; text: string }[];
}

/** A Walmart product chosen for an ingredient. package_size is in the ingredient's unit. */
export interface ProductOption {
  ingredient_id: string;
  walmart_item_id: string;
  product_name: string;
  package_size: number;
  price: number | null;
  image_url: string | null;
  product_url: string | null;
  in_stock: boolean | null;
  last_checked_at: string | null;
}

export interface PantryItem {
  ingredient_id: string;
  quantity: number | null;
  status: "have" | "low" | "out";
  expires_on: string | null;
}

export interface Rating {
  recipe_id: string;
  user_id: string;
  stars: number;
  notes: string | null;
  updated_at: string;
}
