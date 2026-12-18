"use client";

import Link from "next/link";
import { Check, Plus } from "lucide-react";
import type { Recipe } from "@/lib/types";
import { Stars } from "./Stars";

interface RecipeRowProps {
  recipe: Recipe;
  picked: boolean;
  onToggle: () => void;
  stars?: number | null;
  /** One line explaining how the recipe fits the plan. */
  note?: { text: string; tone?: "tint" | "warning" | "neutral" } | null;
}

export function RecipeRow({ recipe, picked, onToggle, stars, note }: RecipeRowProps) {
  return (
    <div className="row-wrap">
      <div className="row" style={{ alignItems: "flex-start", paddingRight: 12 }}>
        <Link href={`/recipes/${recipe.id}`} className="row-main" style={{ color: "inherit" }}>
          <div className="t-headline">{recipe.title}</div>
          <div className="row-sub">{recipe.subtitle}</div>
          <div className="row-meta meta-line num">
            <span>{recipe.activeMinutes} min hands-on</span>
            <span>{recipe.nutritionPerServing.protein} g protein</span>
            {stars != null && <Stars value={stars} size={12} />}
          </div>
          {note && (
            <div className={`t-footnote ${note.tone === "warning" ? "warning" : note.tone === "neutral" ? "secondary" : "tint"}`} style={{ marginTop: 4 }}>
              {note.text}
            </div>
          )}
        </Link>
        <button
          type="button"
          className="toggle-add"
          aria-pressed={picked}
          aria-label={picked ? `Remove ${recipe.title} from next order` : `Add ${recipe.title} to next order`}
          onClick={onToggle}
        >
          <span>{picked ? <Check size={18} strokeWidth={2.6} /> : <Plus size={18} strokeWidth={2.4} />}</span>
        </button>
      </div>
    </div>
  );
}
