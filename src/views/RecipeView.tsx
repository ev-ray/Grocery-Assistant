"use client";

import Image from "next/image";
import { Check, ExternalLink, Plus, Star } from "lucide-react";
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
    <div className="screen has-action-bar">
      <NavBar
        title={recipe.title}
        back={back}
        overlay
        revealAfter={340}
        trailing={
          <button type="button" className="glass-circle glass" onClick={onRate} aria-label={mine ? "Edit your rating" : "Rate this recipe"}>
            <Star size={20} strokeWidth={2.2} fill={mine ? "currentColor" : "none"} style={{ color: mine ? "var(--star)" : undefined }} aria-hidden />
          </button>
        }
      />

      <div className="hero">
        {recipe.image && (
          <Image src={recipe.image.src} alt={recipe.title} fill priority sizes="100vw" style={{ objectFit: "cover" }} />
        )}
      </div>

      <div className="detail-panel">
        <div className="content">
          <div className="inset" style={{ paddingBottom: 20 }}>
            <h1 className="t-title1">{recipe.title}</h1>
            <p className="t-body secondary" style={{ marginTop: 6 }}>{recipe.subtitle}</p>
            {ratings.length > 0 && (
              <div className="meta-line" style={{ marginTop: 10 }}>
                <Stars value={ratings.reduce((s, r) => s + r.stars, 0) / ratings.length} size={14} />
                <span className="t-footnote secondary">
                  {ratings.length === 1 ? "1 rating" : `${ratings.length} ratings`}
                </span>
              </div>
            )}
          </div>

          <div className="section">
            <div className="facts">
              <div className="fact"><strong>{recipe.activeMinutes}m</strong><span>Hands-on</span></div>
              <div className="fact"><strong>{recipe.totalMinutes}m</strong><span>Total</span></div>
              <div className="fact"><strong>{n.protein}g</strong><span>Protein</span></div>
              <div className="fact"><strong>{n.calories}</strong><span>Calories</span></div>
            </div>
            <p className="section-foot">Per serving. Makes 2 servings.</p>
          </div>

          <section className="section" aria-labelledby="ingredients">
            <h2 className="t-title2" id="ingredients" style={{ margin: "0 2px 12px" }}>Ingredients</h2>
            <div className="card">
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
              <p className="section-foot">
                From your kitchen:{" "}
                {staples
                  .map(({ line, ingredient }) => `${ingredient.name.toLowerCase()} (${formatQuantity(line.quantity, ingredient.unit)})`)
                  .join(", ")}
              </p>
            )}
          </section>

          <section className="section" aria-labelledby="steps">
            <h2 className="t-title2" id="steps" style={{ margin: "0 2px 12px" }}>Steps</h2>
            <ol className="card" style={{ listStyle: "none" }}>
              {recipe.steps.map((step, i) => (
                <li className="step" key={i}>
                  <span className="step-num" aria-hidden>{i + 1}</span>
                  <div>
                    <div className="t-headline">{step.title}</div>
                    <p className="t-body" style={{ marginTop: 3 }}>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            {recipe.equipment.length > 0 && <p className="section-foot">You’ll need: {recipe.equipment.join(", ")}</p>}
          </section>

          <section className="section" aria-labelledby="ratings">
            <h2 className="t-title2" id="ratings" style={{ margin: "0 2px 12px" }}>Your notes</h2>
            <div className="card">
              {ratings.map((r) => (
                <div className="row" key={r.name} style={{ alignItems: "flex-start" }}>
                  <div className="row-main">
                    <div className="meta-line">
                      <span className="t-headline">{r.name}</span>
                      <Stars value={r.stars} />
                    </div>
                    {r.notes && <p className="row-sub" style={{ marginTop: 4 }}>{r.notes}</p>}
                  </div>
                </div>
              ))}
              <button type="button" className="row tint t-headline" onClick={onRate}>
                {mine ? "Edit your rating" : "Rate this recipe after you cook it"}
              </button>
            </div>
          </section>

          <div className="section">
            <a
              className="t-footnote"
              href={recipe.source.url}
              target="_blank"
              rel="noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 4, minHeight: 44, padding: "0 6px" }}
            >
              Adapted from {recipe.source.name}
              <ExternalLink size={13} aria-hidden />
            </a>
          </div>
        </div>
      </div>

      <div className="action-float">
        <button
          type="button"
          className={`capsule block glass${picked ? "" : " tinted"}`}
          onClick={onToggle}
          aria-pressed={picked}
          style={picked ? { color: "var(--tint)" } : undefined}
        >
          {picked ? <Check size={20} strokeWidth={2.6} aria-hidden /> : <Plus size={20} strokeWidth={2.6} aria-hidden />}
          {picked ? "In your next order" : "Add to next order"}
        </button>
      </div>
    </div>
  );
}
