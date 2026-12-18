"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Clock, Plus } from "lucide-react";
import type { Recipe } from "@/lib/types";
import { Stars } from "./Stars";

interface RecipeCardProps {
  recipe: Recipe;
  picked: boolean;
  onToggle: () => void;
  stars?: number | null;
  /** One line on how the recipe fits the plan. */
  note?: { text: string; tone?: "tint" | "neutral" } | null;
  variant?: "feed" | "shelf";
  priority?: boolean;
}

export function RecipeCard({ recipe, picked, onToggle, stars, note, variant = "feed", priority }: RecipeCardProps) {
  const shelf = variant === "shelf";
  return (
    <article className={`recipe-card${shelf ? " shelf-card" : ""}`}>
      <Link href={`/recipes/${recipe.id}`} style={{ color: "inherit", display: "block" }}>
        <div className="photo">
          {recipe.image && (
            <Image
              src={recipe.image.src}
              alt={recipe.title}
              fill
              sizes={shelf ? "300px" : "(max-width: 760px) 100vw, 720px"}
              style={{ objectFit: "cover" }}
              priority={priority}
            />
          )}
          {!shelf && (
            <div className="photo-chips">
              <span className="photo-chip glass">
                <Clock size={13} strokeWidth={2.4} aria-hidden />
                {recipe.activeMinutes} min
              </span>
              <span className="photo-chip glass num">{recipe.nutritionPerServing.protein} g protein</span>
            </div>
          )}
        </div>
        <div className="body">
          <h3 className={shelf ? "t-headline" : "t-title3"} style={shelf ? undefined : { fontWeight: 700 }}>
            {recipe.title}
          </h3>
          <p className={shelf ? "t-footnote secondary" : "t-subhead secondary"} style={{ marginTop: 3 }}>
            {shelf ? `${recipe.activeMinutes} min · ${recipe.nutritionPerServing.protein} g protein` : recipe.subtitle}
          </p>
          {!shelf && stars != null && (
            <div style={{ marginTop: 8 }}>
              <Stars value={stars} size={13} />
            </div>
          )}
          {note && <span className={`fit${note.tone === "neutral" ? " neutral" : ""}`}>{note.text}</span>}
        </div>
      </Link>
      <button
        type="button"
        className={`add add-toggle glass${picked ? " tinted" : ""}`}
        aria-pressed={picked}
        aria-label={picked ? `Remove ${recipe.title} from next order` : `Add ${recipe.title} to next order`}
        onClick={onToggle}
      >
        {picked ? <Check size={20} strokeWidth={2.8} aria-hidden /> : <Plus size={20} strokeWidth={2.6} aria-hidden />}
      </button>
    </article>
  );
}
