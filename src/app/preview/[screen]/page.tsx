"use client";

import { use, useMemo, useState } from "react";
import { TabBar } from "@/components/TabBar";
import { recipeById, recipes } from "@/lib/catalog";
import { buildGroceryList, fillWeek, rankSuggestions, sumIngredients } from "@/lib/planner";
import type { ProductOption } from "@/lib/types";
import { GroceriesView } from "@/views/GroceriesView";
import { MenuView } from "@/views/MenuView";
import { RecipeView } from "@/views/RecipeView";
import { getIngredient } from "@/lib/catalog";
import { MockApp } from "../MockApp";
import WeekPage from "@/app/(app)/week/page";
import KitchenPage from "@/app/(app)/kitchen/page";
import StaplesPage from "@/app/(app)/kitchen/staples/page";
import ProductsPage from "@/app/(app)/kitchen/products/page";
import GroceriesPage from "@/app/(app)/groceries/page";

/*
 * Design preview with sample data. Product names and prices here are
 * placeholders, not real Walmart listings.
 */
const SAMPLE_PACKS: Record<string, [string, number, number]> = {
  // ingredientId: [product name, package size in catalog unit, price]
  "chicken-thigh": ["Boneless Skinless Chicken Thighs, 1.5 lb", 24, 6.12],
  "chicken-breast": ["Boneless Skinless Chicken Breasts, 1.5 lb", 24, 6.84],
  "sirloin-steak": ["Top Sirloin Steak, 1 lb", 16, 9.47],
  "ground-turkey": ["93% Lean Ground Turkey, 1 lb", 16, 4.97],
  "ground-beef": ["93% Lean Ground Beef, 1 lb", 16, 6.48],
  shrimp: ["Frozen Raw Shrimp, 2 lb bag", 32, 12.97],
  salmon: ["Atlantic Salmon Fillets, 2 ct", 12, 9.98],
  cod: ["Frozen Cod Fillets, 1 lb", 16, 6.97],
  "pork-tenderloin": ["Pork Tenderloin, 1.25 lb", 20, 6.25],
  cilantro: ["Fresh Cilantro, bunch", 1, 0.78],
  lime: ["Fresh Limes, each", 1, 0.32],
  "green-onion": ["Green Onions, bunch", 6, 0.98],
  "sour-cream": ["Light Sour Cream, 16 oz", 32, 2.12],
  "jasmine-rice": ["Jasmine Rice, 2 lb", 4.5, 3.24],
  "greek-yogurt": ["Plain Nonfat Greek Yogurt, 32 oz", 4, 4.97],
  "bell-pepper": ["Green Bell Pepper, each", 1, 0.84],
  "yellow-onion": ["Yellow Onions, 3 lb bag", 6, 3.12],
  garlic: ["Fresh Garlic, 3 ct", 30, 1.47],
  "cabbage-slaw": ["Classic Coleslaw Mix, 14 oz", 14, 1.97],
  cucumber: ["Cucumber, each", 1, 0.68],
  avocado: ["Hass Avocado, each", 1, 0.98],
  "black-beans": ["Black Beans, 15 oz can", 1, 0.84],
  cheddar: ["Sharp Cheddar, Shredded, 8 oz", 2, 2.28],
  eggs: ["Large White Eggs, 12 ct", 12, 3.12],
  "cherry-tomato": ["Cherry Tomatoes, 10 oz", 10, 2.48],
  "flour-tortilla": ["Flour Tortillas, 10 ct", 10, 2.24],
};

function sampleProducts(): ProductOption[] {
  const out: ProductOption[] = Object.entries(SAMPLE_PACKS).map(([ingredient_id, [name, size, price]], i) => ({
    ingredient_id,
    walmart_item_id: String(10000000 + i),
    product_name: name,
    package_size: size,
    price,
    image_url: null,
    product_url: null,
    in_stock: true,
    last_checked_at: null,
  }));
  // A bulk option to show the bulk-saving note.
  out.push({ ...out.find((o) => o.ingredient_id === "jasmine-rice")!, walmart_item_id: "19999999", product_name: "Jasmine Rice, 5 lb", package_size: 11.25, price: 5.98 });
  return out;
}

const STARS = new Map([
  ["smoky-chicken-burrito-bowls", 4.5],
  ["gochujang-chicken-rice-bowls", 5],
  ["teriyaki-salmon-broccoli", 4],
  ["turkey-taco-skillet", 3.5],
]);

export default function Preview({ params }: { params: Promise<{ screen: string }> }) {
  const { screen } = use(params);
  const products = useMemo(sampleProducts, []);
  const [picked, setPicked] = useState<string[]>(() => {
    const seed = recipes.find((r) => r.id.includes("burrito"))?.id;
    return seed ? fillWeek({ recipeIds: [seed], pantry: [], products: [] }, screen === "menu" ? 3 : 5) : [];
  });
  const pantry = [{ ingredient_id: "cilantro", quantity: 0.5, status: "have" as const, expires_on: "2999-01-01" }];

  const input = { recipeIds: picked, pantry, products };
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  if (screen === "menu") {
    return (
      <>
        <MenuView
          recipes={recipes}
          pickedIds={picked}
          target={5}
          suggestions={rankSuggestions(input, { averageStars: STARS })}
          averageStars={STARS}
          onToggle={toggle}
          onFillWeek={() => setPicked(fillWeek(input, 5, { averageStars: STARS }))}
        />
        <TabBar active="/" groceryBadge={buildGroceryList(input).toBuy.length} />
      </>
    );
  }

  const PAGES: Record<string, [() => React.ReactNode, string]> = {
    week: [WeekPage, "/week"],
    kitchen: [KitchenPage, "/kitchen"],
    staples: [StaplesPage, "/kitchen"],
    products: [ProductsPage, "/kitchen"],
    "groceries-live": [GroceriesPage, "/groceries"],
  };
  if (PAGES[screen]) {
    const [Page, tab] = PAGES[screen];
    return (
      <MockApp products={products} picked={picked} ordered={picked}>
        <Page />
        <TabBar active={tab} />
      </MockApp>
    );
  }

  if (screen === "groceries") {
    const list = buildGroceryList(input);
    return (
      <>
        <GroceriesView list={list} recipeIds={picked} onOpenLine={() => {}} cartUrl="#" onCartOpened={() => {}} />
        <TabBar active="/groceries" groceryBadge={list.toBuy.length} />
      </>
    );
  }

  const recipe = recipeById.get(screen) ?? recipeById.get(picked[0])!;
  const covered = new Set(
    [...sumIngredients([recipe.id]).keys()].filter((id) => pantry.some((p) => p.ingredient_id === id && !getIngredient(id).staple)),
  );
  return (
    <>
      <RecipeView
        recipe={recipe}
        picked={picked.includes(recipe.id)}
        onToggle={() => toggle(recipe.id)}
        inPantry={covered}
        ratings={[
          { name: "You", stars: 5, notes: "Double the lime crema next time. Chicken was perfect at 6 minutes a side.", isMe: true },
          { name: "Partner", stars: 4, notes: null, isMe: false },
        ]}
        onRate={() => {}}
        back={{ href: "/preview/menu", label: "Menu" }}
      />
      <TabBar active="/" />
    </>
  );
}
