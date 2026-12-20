"use client";

import { Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { RecipeCard } from "@/components/RecipeCard";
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

  const pickedRecipes = pickedIds.map((id) => byId.get(id)).filter((r): r is Recipe => !!r);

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
        <section className="section" aria-labelledby="next-order" style={{ marginBottom: 18 }}>
          <div className="section-head">
            <h2 className="t-title2" id="next-order">Next order</h2>
            <span className="progress" aria-label={`${pickedIds.length} of ${target} dinners picked`}>
              {Array.from({ length: target }, (_, i) => (
                <i key={i} className={i < pickedIds.length ? "on" : undefined} />
              ))}
            </span>
          </div>
          <div className="shelf">
            {pickedRecipes.map((r, i) => (
              <RecipeCard
                key={r.id}
                recipe={r}
                picked
                onToggle={() => onToggle(r.id)}
                variant="shelf"
                priority={i < 2}
              />
            ))}
            {remaining > 0 && (
              <button type="button" className="shelf-empty" onClick={onFillWeek}>
                <span className="t-headline" style={{ color: "var(--label)" }}>
                  {pickedIds.length === 0 ? `Pick ${target} dinners` : `${remaining} more to go`}
                </span>
                <span className="t-footnote">
                  {pickedIds.length === 0
                    ? "Tap + on any recipe, or let the app choose a week that shares ingredients."
                    : "Let the app choose dinners that use up what your picks leave over."}
                </span>
                <span className="action t-subhead">
                  <Sparkles size={16} aria-hidden />
                  {pickedIds.length === 0 ? "Pick for me" : `Pick ${remaining} for me`}
                </span>
              </button>
            )}
          </div>
        </section>

        <section className="section" aria-labelledby="all-recipes">
          <div className="section-head">
            <h2 className="t-title2" id="all-recipes">Recipes</h2>
          </div>
          <label className="search-field" style={{ marginBottom: 12 }}>
            <Search size={18} aria-hidden />
            <input
              type="search"
              placeholder="Search by dish, cuisine or ingredient"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search recipes"
            />
          </label>
          <div className="segmented" style={{ marginBottom: 18 }} role="group" aria-label="Sort recipes">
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
            <div className="stack" style={{ gap: 18 }}>
              {rest.map((r) => (
                <RecipeCard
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
            <p className="t-subhead secondary" style={{ padding: "0 6px" }}>
              No recipes match “{query}”.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
