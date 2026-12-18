"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { RatingSheet } from "@/components/RatingSheet";
import { recipeById } from "@/lib/catalog";
import { WeekView, type WeekMeal } from "@/views/WeekView";

export default function WeekPage() {
  const { currentPlan, ratings, userId, setCooked, rate } = useApp();
  const [rating, setRating] = useState<WeekMeal | null>(null);

  const meals: WeekMeal[] = (currentPlan?.meals ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((m) => ({
      id: m.id,
      recipeId: m.recipe_id,
      cooked: !!m.cooked_at,
      myStars: ratings.find((r) => r.recipe_id === m.recipe_id && r.user_id === userId)?.stars ?? null,
    }));

  const mine = rating ? ratings.find((r) => r.recipe_id === rating.recipeId && r.user_id === userId) : undefined;

  return (
    <>
      <WeekView
        meals={meals}
        orderedOn={currentPlan?.ordered_at ?? null}
        onToggleCooked={async (m) => {
          await setCooked(m.id, !m.cooked);
          if (!m.cooked && !m.myStars) setRating(m);
        }}
        onRate={setRating}
      />
      <RatingSheet
        open={!!rating}
        onClose={() => setRating(null)}
        recipeTitle={rating ? recipeById.get(rating.recipeId)?.title ?? "" : ""}
        initial={mine ? { stars: mine.stars, notes: mine.notes } : undefined}
        onSave={(stars, notes) => rating && rate(rating.recipeId, stars, notes)}
      />
    </>
  );
}
