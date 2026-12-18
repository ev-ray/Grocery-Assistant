"use client";

import { Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { RecipeRow } from "@/components/RecipeRow";
import type { Suggestion } from "@/lib/planner";
import type { Recipe } from "@/lib/types";
import { joinList, shortIngredientName } from "@/lib/text";

type Sort = "fit" | "quick" | "rated";

interface MenuViewProps {
  recipes: Recipe[];
  pickedIds: string[];
  target: number;
  suggestions: Suggestion[];
  averageStars: Map<string, number>;
  onToggle: (recipeId: string) => void;
  onFillWeek: () => void;
}

export function MenuView({ recipes, pickedIds, target, suggestions, averageStars, onToggle, onFillWeek }: MenuViewProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("fit");
  const picked = new Set(pickedIds);
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const fitById = useMemo(() => new Map(suggestions.map((s) => [s.recipe.id, s])), [suggestions]);

  const q = query.trim().toLowerCase();
  const matches = (r: Recipe) =>
    !q || [r.title, r.subtitle, r.cuisine, ...r.tags].some((t) => t.toLowerCase().includes(q));

  const pickedRecipes = pickedIds.map((id) => byId.get(id)).filter((r): r is Recipe => !!r && matches(r));

  let rest = recipes.filter((r) => !picked.has(r.id) && matches(r));
  if (sort === "fit") {
    rest = [...rest].sort((a, b) => (fitById.get(b.id)?.score ?? 0) - (fitById.get(a.id)?.score ?? 0));
  } else if (sort === "quick") {
    rest = [...rest].sort((a, b) => a.activeMinutes - b.activeMinutes || a.totalMinutes - b.totalMinutes);
  } else {
    rest = [...rest].sort((a, b) => (averageStars.get(b.id) ?? 0) - (averageStars.get(a.id) ?? 0));
  }

  const noteFor = (r: Recipe) => {
    if (pickedIds.length === 0) return null;
    const fit = fitById.get(r.id);
    if (!fit) return null;
    if (fit.usesUp.length > 0) {
      return { text: `Uses up ${joinList(fit.usesUp.map((i) => shortIngredientName(i.name)), 2)}`, tone: "tint" as const };
    }
    if (fit.newPerishables.length >= 2) {
      return { text: `Adds ${joinList(fit.newPerishables.map((i) => shortIngredientName(i.name)), 2)}`, tone: "neutral" as const };
    }
    return null;
  };

  const remaining = Math.max(0, target - pickedIds.length);

  return (
    <div className="screen">
      <NavBar title="Menu" large />
      <div className="content">
        <div className="inset" style={{ marginBottom: 16 }}>
          <label className="search-field">
            <Search size={17} aria-hidden />
            <input
              type="search"
              placeholder="Search recipes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search recipes"
            />
          </label>
        </div>

        <section className="section" aria-labelledby="next-order">
          <div className="section-header plain" id="next-order">
            <span>Next order</span>
            <span className="t-subhead secondary num" style={{ fontWeight: 400 }}>
              {pickedIds.length} of {target} dinners
            </span>
          </div>
          {pickedRecipes.length > 0 ? (
            <div className="group">
              {pickedRecipes.map((r) => (
                <RecipeRow key={r.id} recipe={r} picked onToggle={() => onToggle(r.id)} stars={averageStars.get(r.id)} />
              ))}
            </div>
          ) : (
            <div className="group">
              <div className="row">
                <div className="row-main">
                  <div className="row-title">No dinners picked yet</div>
                  <div className="row-sub">Tap + on a recipe, or let the app pick a week that shares ingredients.</div>
                </div>
              </div>
            </div>
          )}
          {remaining > 0 && (
            <div style={{ marginTop: 12 }}>
              <button type="button" className="button tinted" onClick={onFillWeek}>
                <Sparkles size={18} aria-hidden />
                {pickedIds.length === 0 ? `Pick ${target} dinners for me` : `Pick ${remaining} more for me`}
              </button>
            </div>
          )}
        </section>

        <section className="section" aria-labelledby="all-recipes">
          <div className="section-header plain" id="all-recipes">
            <span>Recipes</span>
          </div>
          <div className="segmented" style={{ marginBottom: 12 }} role="group" aria-label="Sort recipes">
            {(
              [
                ["fit", "Best fit"],
                ["quick", "Quickest"],
                ["rated", "Top rated"],
              ] as const
            ).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort(key)}>
                {label}
              </button>
            ))}
          </div>
          {rest.length > 0 ? (
            <div className="group">
              {rest.map((r) => (
                <RecipeRow
                  key={r.id}
                  recipe={r}
                  picked={false}
                  onToggle={() => onToggle(r.id)}
                  stars={averageStars.get(r.id)}
                  note={noteFor(r)}
                />
              ))}
            </div>
          ) : (
            <p className="t-subhead secondary inset">No recipes match “{query}”.</p>
          )}
        </section>
      </div>
    </div>
  );
}
