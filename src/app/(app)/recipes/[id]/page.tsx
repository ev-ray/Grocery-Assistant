"use client";

import { notFound, useSearchParams } from "next/navigation";
import { use, useMemo, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { RatingSheet } from "@/components/RatingSheet";
import { getIngredient, recipeById } from "@/lib/catalog";
import { usablePantryQuantity } from "@/lib/planner";
import { RecipeView } from "@/views/RecipeView";

export default function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const from = useSearchParams().get("from");
  const { nextPlan, pantry, ratings, userId, memberName, toggleMeal, rate } = useApp();
  const [rating, setRating] = useState(false);
  const recipe = recipeById.get(id);

  const inPantry = useMemo(() => {
    if (!recipe) return new Set<string>();
    const now = new Date();
    return new Set(
      recipe.ingredients
        .filter((l) => !getIngredient(l.ingredientId).staple)
        .filter((l) => usablePantryQuantity(pantry.find((p) => p.ingredient_id === l.ingredientId), now) >= l.quantity)
        .map((l) => l.ingredientId),
    );
  }, [recipe, pantry]);

  if (!recipe) notFound();

  const recipeRatings = ratings
    .filter((r) => r.recipe_id === id)
    .sort((a, b) => (a.user_id === userId ? -1 : b.user_id === userId ? 1 : 0))
    .map((r) => ({ name: memberName(r.user_id), stars: r.stars, notes: r.notes, isMe: r.user_id === userId }));
  const mine = ratings.find((r) => r.recipe_id === id && r.user_id === userId);
  const back = from === "week" ? { href: "/week", label: "This Week" } : { href: "/", label: "Menu" };

  return (
    <>
      <RecipeView
        recipe={recipe}
        picked={!!nextPlan?.meals.some((m) => m.recipe_id === id)}
        onToggle={() => toggleMeal(id)}
        inPantry={inPantry}
        ratings={recipeRatings}
        onRate={() => setRating(true)}
        back={back}
      />
      <RatingSheet
        open={rating}
        onClose={() => setRating(false)}
        recipeTitle={recipe.title}
        initial={mine ? { stars: mine.stars, notes: mine.notes } : undefined}
        onSave={(stars, notes) => rate(id, stars, notes)}
      />
    </>
  );
}
