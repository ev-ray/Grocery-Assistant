/** "a", "a and b", "a, b and c". Longer lists end with "and N more". */
export function joinList(items: string[], max = 3): string {
  if (items.length === 0) return "";
  if (items.length > max) {
    const shown = items.slice(0, max - 1);
    return `${shown.join(", ")} and ${items.length - shown.length} more`;
  }
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Short, lowercase ingredient name for running text: "Baby spinach" -> "baby spinach". */
export function shortIngredientName(name: string): string {
  return name
    .replace(/^(Boneless skinless|Lean|Plain nonfat|Low-fat|Light|Shredded|Crumbled|Grated|Canned|Frozen raw|Frozen|Fresh|Sliced)\s+/i, "")
    .replace(/,.*$/, "")
    .replace(/\s*\(.*\)$/, "")
    .toLowerCase();
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
