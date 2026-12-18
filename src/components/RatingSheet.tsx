"use client";

import { useState } from "react";
import { Sheet } from "./Sheet";
import { StarsInput } from "./Stars";

interface RatingSheetProps {
  open: boolean;
  onClose: () => void;
  recipeTitle: string;
  initial?: { stars: number; notes: string | null };
  onSave: (stars: number, notes: string) => void;
}

export function RatingSheet({ open, onClose, recipeTitle, initial, onSave }: RatingSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Rate">
      <RatingForm key={`${open}`} recipeTitle={recipeTitle} initial={initial} onSave={(s, n) => { onSave(s, n); onClose(); }} />
    </Sheet>
  );
}

function RatingForm({ recipeTitle, initial, onSave }: Omit<RatingSheetProps, "open" | "onClose">) {
  const [stars, setStars] = useState(initial?.stars ?? 0);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  return (
    <div className="inset">
      <p className="t-title2" style={{ textAlign: "center", margin: "4px 0 14px" }}>{recipeTitle}</p>
      <StarsInput value={stars} onChange={setStars} />
      <div className="card" style={{ marginTop: 20 }}>
        <label className="field" style={{ alignItems: "flex-start" }}>
          <textarea
            id="rating-notes"
            aria-label="Notes for next time"
            placeholder="What would you change next time? More garlic, less rice, cook the chicken a minute longer…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>
      <p className="section-foot">Both of you see these notes on the recipe.</p>
      <button type="button" className="capsule block glass tinted" style={{ marginTop: 20 }} disabled={stars === 0} onClick={() => onSave(stars, notes)}>
        Save rating
      </button>
    </div>
  );
}
