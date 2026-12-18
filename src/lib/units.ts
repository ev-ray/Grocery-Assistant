const FRACTIONS: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
];

/** 1.5 -> "1½", 0.333 -> "⅓", 2 -> "2". Falls back to one decimal. */
export function formatNumber(n: number): string {
  if (n <= 0) return "0";
  const whole = Math.floor(n + 1e-6);
  const frac = n - whole;
  if (frac < 0.04) return String(whole);
  if (frac > 0.96) return String(whole + 1);
  for (const [value, glyph] of FRACTIONS) {
    if (Math.abs(frac - value) < 0.04) return whole ? `${whole}${glyph}` : glyph;
  }
  return (Math.round(n * 10) / 10).toString();
}

const PLURALS: Record<string, string> = {
  clove: "cloves",
  stalk: "stalks",
  bunch: "bunches",
  can: "cans",
  slice: "slices",
  cup: "cups",
  inch: "inches",
};

const COUNT_UNITS = new Set(["each"]);

/**
 * Human quantity for an ingredient in its catalog unit.
 * Weight in oz switches to lb at 16 oz.
 */
export function formatQuantity(quantity: number, unit: string): string {
  if (unit === "oz" && quantity >= 16) {
    return `${formatNumber(quantity / 16)} lb`;
  }
  if (COUNT_UNITS.has(unit)) return formatNumber(quantity);
  const plural = quantity > 1 + 1e-6 ? PLURALS[unit] ?? unit : unit;
  return `${formatNumber(quantity)} ${plural}`;
}

/** "2 Yellow onions" style label for count units, "12 oz Chicken thighs" otherwise. */
export function formatIngredientLine(quantity: number, unit: string, name: string): string {
  if (COUNT_UNITS.has(unit)) {
    return `${formatNumber(quantity)} ${name.toLowerCase()}`;
  }
  return `${formatQuantity(quantity, unit)} ${name.toLowerCase()}`;
}

export function formatPrice(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
