"use client";

import { Check, CalendarDays } from "lucide-react";
import Link from "next/link";
import { NavBar } from "@/components/NavBar";
import { Stars } from "@/components/Stars";
import { recipeById } from "@/lib/catalog";
import { plural } from "@/lib/text";

export interface WeekMeal {
  id: string;
  recipeId: string;
  cooked: boolean;
  /** This person's rating, if any. */
  myStars: number | null;
}

interface WeekViewProps {
  meals: WeekMeal[];
  orderedOn: string | null;
  onToggleCooked: (meal: WeekMeal) => void;
  onRate: (meal: WeekMeal) => void;
}

function MealRow({ meal, onToggleCooked, onRate }: { meal: WeekMeal } & Omit<WeekViewProps, "meals" | "orderedOn">) {
  const recipe = recipeById.get(meal.recipeId);
  if (!recipe) return null;
  return (
    <div className="row week-row" style={{ "--inset": "86px" } as React.CSSProperties}>
      <Link href={`/recipes/${recipe.id}?from=week`} className="week-link">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {recipe.image ? <img className="thumb lg" src={recipe.image.src} alt="" /> : <span className="thumb lg" />}
        <div className="row-main">
          <div className={meal.cooked ? "row-title secondary" : "row-title"}>{recipe.title}</div>
          <div className="row-meta num">
            {meal.cooked ? (meal.myStars ? <Stars value={meal.myStars} size={13} /> : "Cooked") : `${recipe.activeMinutes} min hands-on`}
          </div>
        </div>
      </Link>
      {meal.cooked && !meal.myStars ? (
        <button type="button" className="text-button" onClick={() => onRate(meal)}>Rate</button>
      ) : null}
      <button
        type="button"
        className={meal.cooked ? "check-circle on" : "check-circle"}
        onClick={() => onToggleCooked(meal)}
        aria-pressed={meal.cooked}
        aria-label={meal.cooked ? `Mark ${recipe.title} not cooked` : `Mark ${recipe.title} cooked`}
      >
        <Check size={18} strokeWidth={3} aria-hidden />
      </button>
    </div>
  );
}

export function WeekView({ meals, orderedOn, onToggleCooked, onRate }: WeekViewProps) {
  const toCook = meals.filter((m) => !m.cooked);
  const cooked = meals.filter((m) => m.cooked);

  if (meals.length === 0) {
    return (
      <div className="screen">
        <NavBar title="This Week" large />
        <div className="empty">
          <CalendarDays size={44} strokeWidth={1.5} aria-hidden />
          <p className="t-title3">Nothing ordered yet</p>
          <p className="t-subhead secondary">After you place a Walmart order from Groceries, those dinners show up here to cook.</p>
        </div>
      </div>
    );
  }

  const ordered = orderedOn ? new Date(orderedOn).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }) : null;

  return (
    <div className="screen">
      <NavBar title="This Week" large />
      <div className="content">
        <p className="t-subhead secondary inset" style={{ marginBottom: 20 }}>
          {toCook.length === 0 ? "All cooked. Pick next week’s dinners on the Menu tab." : `${plural(toCook.length, "dinner")} left to cook`}
          {ordered ? ` · Ordered ${ordered}` : ""}
        </p>
        {toCook.length > 0 && (
          <section className="section" aria-labelledby="to-cook">
            <h2 className="section-label" id="to-cook">To cook</h2>
            <div className="card">
              {toCook.map((m) => <MealRow key={m.id} meal={m} onToggleCooked={onToggleCooked} onRate={onRate} />)}
            </div>
          </section>
        )}
        {cooked.length > 0 && (
          <section className="section" aria-labelledby="cooked">
            <h2 className="section-label" id="cooked">Cooked</h2>
            <div className="card">
              {cooked.map((m) => <MealRow key={m.id} meal={m} onToggleCooked={onToggleCooked} onRate={onRate} />)}
            </div>
            <p className="section-foot">Ratings shape what the Menu suggests next.</p>
          </section>
        )}
      </div>
    </div>
  );
}
