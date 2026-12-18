"use client";

import { useMemo } from "react";
import { useApp } from "@/components/AppProvider";
import { recipes } from "@/lib/catalog";
import { fillWeek, rankSuggestions } from "@/lib/planner";
import { MenuView } from "@/views/MenuView";

export default function MenuPage() {
  const { nextPlan, household, pantry, products, averageStars, recentlyCooked, toggleMeal, setMeals } = useApp();
  const pickedIds = useMemo(() => nextPlan?.meals.map((m) => m.recipe_id) ?? [], [nextPlan]);
  const target = household?.meals_per_week ?? 5;
  const input = useMemo(() => ({ recipeIds: pickedIds, pantry, products }), [pickedIds, pantry, products]);
  const suggestions = useMemo(() => rankSuggestions(input, { averageStars, recentlyCooked }), [input, averageStars, recentlyCooked]);

  return (
    <MenuView
      recipes={recipes}
      pickedIds={pickedIds}
      target={target}
      suggestions={suggestions}
      averageStars={averageStars}
      onToggle={toggleMeal}
      onFillWeek={() => setMeals(fillWeek(input, target, { averageStars, recentlyCooked }))}
    />
  );
}
