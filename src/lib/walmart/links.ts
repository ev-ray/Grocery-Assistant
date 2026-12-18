/**
 * Walmart product pages look like https://www.walmart.com/ip/Product-Name/123456789.
 * The trailing number is the item ID the cart link needs.
 * Also accepts a bare item ID.
 */
export function parseWalmartItemId(input: string): string | null {
  const text = input.trim();
  if (/^\d{5,12}$/.test(text)) return text;
  const match = text.match(/walmart\.com\/ip\/(?:[^/?#]+\/)?(\d{5,12})(?:[/?#]|$)/i);
  return match ? match[1] : null;
}

export function walmartProductUrl(itemId: string): string {
  return `https://www.walmart.com/ip/${itemId}`;
}

/**
 * One link that adds every item to the signed-in shopper's Walmart cart.
 * Opening it in the Walmart app or on walmart.com fills the cart; checkout,
 * pickup slot and payment stay in Walmart.
 */
export function walmartCartUrl(items: { itemId: string; quantity: number }[]): string {
  const list = items
    .filter((i) => i.quantity > 0)
    .map((i) => `${i.itemId}|${i.quantity}`)
    .join(",");
  return `https://affil.walmart.com/cart/addToCart?items=${list}`;
}

const SIZE_PATTERNS: { re: RegExp; unit: "oz" | "lb" | "fl oz" | "ct" }[] = [
  { re: /(\d+(?:\.\d+)?)\s*fl\.?\s*oz\b/i, unit: "fl oz" },
  { re: /(\d+(?:\.\d+)?)\s*(?:lb|lbs|pound|pounds)\b/i, unit: "lb" },
  { re: /(\d+(?:\.\d+)?)\s*(?:oz|ounce|ounces)\b/i, unit: "oz" },
  { re: /(\d+)\s*(?:ct|count|pack|pk|each)\b/i, unit: "ct" },
];

/**
 * Best guess at a package size, in the ingredient's catalog unit, from a
 * product title like "Great Value Chicken Thighs, 2.5 lb". The person
 * confirms it before it's saved.
 */
export function guessPackageSize(title: string, ingredientUnit: string): number | null {
  for (const { re, unit } of SIZE_PATTERNS) {
    const m = title.match(re);
    if (!m) continue;
    const value = parseFloat(m[1]);
    if (ingredientUnit === "oz") {
      if (unit === "lb") return value * 16;
      if (unit === "oz") return value;
    }
    if (ingredientUnit === "each" && unit === "ct") return value;
    if (ingredientUnit === "cup" && unit === "fl oz") return value / 8;
    if (ingredientUnit === "tbsp" && (unit === "fl oz" || unit === "oz")) return value * 2;
    if (ingredientUnit === "tsp" && unit === "oz") return value * 6;
  }
  return null;
}
