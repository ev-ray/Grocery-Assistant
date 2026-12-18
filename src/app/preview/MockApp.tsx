"use client";

import type { ReactNode } from "react";
import { AppContext, type AppState } from "@/components/AppProvider";
import { buildGroceryList } from "@/lib/planner";
import type { PantryItem, ProductOption } from "@/lib/types";

const noop = async () => {};

function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
}

/** Sample household state so the real pages can render in the design preview. */
export function MockApp({ products, picked, ordered, children }: { products: ProductOption[]; picked: string[]; ordered: string[]; children: ReactNode }) {
  const pantry: PantryItem[] = [
    { ingredient_id: "cilantro", quantity: 0.5, status: "have", expires_on: inDays(2) },
    { ingredient_id: "jasmine-rice", quantity: 6.75, status: "have", expires_on: null },
    { ingredient_id: "greek-yogurt", quantity: 2.5, status: "have", expires_on: inDays(9) },
    { ingredient_id: "flour-tortilla", quantity: 4, status: "have", expires_on: inDays(5) },
    { ingredient_id: "soy-sauce", quantity: null, status: "low", expires_on: null },
  ];
  const value: AppState = {
    status: "ready",
    error: null,
    session: null,
    userId: "me",
    household: { id: "h", name: "Our kitchen", invite_code: "K7QP4M", meals_per_week: 5 },
    members: [
      { user_id: "me", display_name: "Evan" },
      { user_id: "p", display_name: "Dano" },
    ],
    nextPlan: { id: "n", status: "planning", ordered_at: null, created_at: "", meals: picked.map((r, i) => ({ id: `n${i}`, recipe_id: r, position: i, cooked_at: null })) },
    currentPlan: {
      id: "c",
      status: "ordered",
      ordered_at: inDays(-3),
      created_at: "",
      meals: ordered.map((r, i) => ({ id: `c${i}`, recipe_id: r, position: i, cooked_at: i < 2 ? inDays(-1) : null })),
    },
    ratings: ordered[0] ? [{ recipe_id: ordered[0], user_id: "me", stars: 5, notes: null, updated_at: "" }] : [],
    pantry,
    products,
    skip: new Set(),
    list: buildGroceryList({ recipeIds: picked, pantry, products }),
    averageStars: new Map(),
    recentlyCooked: new Set(),
    memberName: (id) => (id === "me" ? "Evan" : "Dano"),
    toast: null,
    reload: noop,
    showToast: () => {},
    toggleMeal: noop,
    setMeals: noop,
    setCooked: noop,
    rate: noop,
    savePantry: noop,
    removePantry: noop,
    saveProduct: noop,
    removeProduct: noop,
    updateProducts: noop,
    toggleSkip: () => {},
    placeOrder: noop,
    updateHousehold: noop,
    createHousehold: noop,
    joinHousehold: noop,
    signOut: noop,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
