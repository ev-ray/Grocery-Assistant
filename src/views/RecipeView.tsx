"use client";

import { Check, ExternalLink, Plus } from "lucide-react";
import { NavBar } from "@/components/NavBar";
import { Stars } from "@/components/Stars";
import { getIngredient } from "@/lib/catalog";
import type { Recipe } from "@/lib/types";
import { formatQuantity } from "@/lib/units";

export interface RatingDisplay {
  name: string;
  stars: number;
  notes: string | null;
  isMe: boolean;
}

interface RecipeViewProps {
  recipe: Recipe;
  picked: boolean;
  onToggle: () => void;
  /** Ingredient IDs fully covered by the pantry. */
  inPantry: Set<string>;
  ratings: RatingDisplay[];
  onRate: () => void;
  back: { href: string; label: string };
}

export function RecipeView({ recipe, picked, onToggle, inPantry, ratings, onRate, back }: RecipeViewProps) {
  const lines = recipe.ingredients.map((line) => ({ line, ingredient: getIngredient(line.ingredientId) }));
  const shopping = lines.filter((l) => !l.ingredient.staple);
  const staples = lines.filter((l) => l.ingredient.staple);
  const n = recipe.nutritionPerServing;
  const mine = ratings.find((r) => r.isMe);

  return (
    <div className="screen">
      <NavBar title={recipe.title} back={back} />
      <div className="content">
        <div className="inset" style={{ paddingTop: 4, paddingBottom: 20 }}>
          <h1 className="t-title1">{recipe.title}</h1>
          <p className="t-body secondary" style={{ marginTop: 4 }}>{recipe.subtitle}</p>
        </div>

        <div className="section">
          <div className="facts">
            <div><strong>{recipe.activeMinutes} min</strong><span>Hands-on</span></div>
            <div><strong>{recipe.totalMinutes} min</strong><span>Total</span></div>
            <div><strong>{n.protein} g</strong><span>Protein</span></div>
            <div><strong>{n.calories}</strong><span>Calories</span></div>
          </div>
          <p className="section-footer">{recipe.cuisine}. Nutrition is per serving; makes 2 servings.</p>
        </div>

        <div className="section">
          <button type="button" className={`button ${picked ? "tinted" : "filled"}`} onClick={onToggle} aria-pressed={picked}>
            {picked ? <Check size={20} strokeWidth={2.4} aria-hidden /> : <Plus size={20} strokeWidth={2.4} aria-hidden />}
            {picked ? "In your next order" : "Add to next order"}
          </button>
        </div>

        <section className="section" aria-labelledby="ingredients">
          <h2 className="section-header" id="ingredients">Ingredients</h2>
          <div className="group">
            {shopping.map(({ line, ingredient }) => (
              <div className="row" key={line.ingredientId}>
                <div className="row-main">
                  <div className="row-title">{ingredient.name}</div>
                  {line.prep && <div className="row-sub">{line.prep}</div>}
                </div>
                {inPantry.has(ingredient.id) && <span className="pill neutral">In pantry</span>}
                <span className="row-value num">{formatQuantity(line.quantity, ingredient.unit)}</span>
              </div>
            ))}
          </div>
          {staples.length > 0 && (
            <p className="section-footer">
              From your kitchen: {staples.map(({ line, ingredient }) => `${ingredient.name.toLowerCase()} (${formatQuantity(line.quantity, ingredient.unit)})`).join(", ")}
            </p>
          )}
        </section>

        <section className="section" aria-labelledby="steps">
          <h2 className="section-header" id="steps">Steps</h2>
          <ol className="group steps" style={{ listStyle: "none" }}>
            {recipe.steps.map((step, i) => (
              <li className="step" key={i}>
                <span className="step-num" aria-hidden>{i + 1}</span>
                <div>
                  <div className="t-headline">{step.title}</div>
                  <p className="t-body" style={{ marginTop: 2 }}>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          {recipe.equipment.length > 0 && (
            <p className="section-footer">You’ll need: {recipe.equipment.join(", ")}</p>
          )}
        </section>

        <section className="section" aria-labelledby="ratings">
          <h2 className="section-header" id="ratings">Ratings and notes</h2>
          <div className="group">
            {ratings.map((r) => (
              <div className="row" key={r.name} style={{ alignItems: "flex-start" }}>
                <div className="row-main">
                  <div className="meta-line" style={{ alignItems: "center" }}>
                    <span className="t-headline">{r.name}</span>
                    <Stars value={r.stars} />
                  </div>
                  {r.notes && <p className="row-sub" style={{ marginTop: 4 }}>{r.notes}</p>}
                </div>
              </div>
            ))}
            <button type="button" className="row tint" onClick={onRate}>
              {mine ? "Edit your rating" : "Rate this recipe"}
            </button>
          </div>
        </section>

        <div className="section">
          <a className="t-footnote" href={recipe.source.url} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 4, minHeight: 44, padding: "0 4px" }}>
            Adapted from {recipe.source.name}
            <ExternalLink size={13} aria-hidden />
          </a>
        </div>
      </div>
    </div>
  );
}
