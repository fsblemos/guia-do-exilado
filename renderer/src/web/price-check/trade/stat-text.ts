// Pure helpers (no Angular), so the Node tests can import them.

// Same for the item and the site.
export function normalizeStat(text: string): { key: string; values: number[] } {
  const values: number[] = [];
  const t = text
    .replace(/[+-]?\d+(?:\.\d+)?/g, (m) => {
      values.push(parseFloat(m));
      return '#';
    })
    .replace(/\+#/g, '#')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return { key: t, values };
}
