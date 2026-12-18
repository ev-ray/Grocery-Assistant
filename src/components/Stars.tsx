import { Star } from "lucide-react";

export function Stars({ value, size = 13 }: { value: number; size?: number }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          strokeWidth={1.8}
          fill={n <= rounded ? "currentColor" : n - 0.5 === rounded ? "url(#half)" : "none"}
          aria-hidden
        />
      ))}
    </span>
  );
}

export function StarsInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="stars-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
        >
          <Star size={34} strokeWidth={1.6} fill={n <= value ? "currentColor" : "none"} aria-hidden />
        </button>
      ))}
    </div>
  );
}
