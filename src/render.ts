type Json = unknown;

function pad(s: string, n: number): string {
  return s.length >= n ? s.slice(0, n) : s + " ".repeat(n - s.length);
}

export function renderList(items: Record<string, unknown>[], columns: { key: string; header: string; width?: number }[]): void {
  if (items.length === 0) {
    console.log("(empty)");
    return;
  }
  const widths = columns.map((c) => c.width ?? Math.max(c.header.length, ...items.map((i) => String(i[c.key] ?? "").slice(0, 40))));
  const header = columns.map((c, i) => pad(c.header, widths[i])).join("  ");
  console.log(header);
  console.log(widths.map((w) => "-".repeat(w)).join("  "));
  for (const item of items) {
    console.log(columns.map((c, i) => pad(String(item[c.key] ?? ""), widths[i])).join("  "));
  }
  console.log(`\n${items.length} item(s)`);
}

export function renderJson(data: Json): void {
  console.log(JSON.stringify(data, null, 2));
}

export function renderOk(message: string): void {
  console.log(`ok: ${message}`);
}

export function renderKv(pairs: Record<string, unknown>): void {
  const maxKey = Math.max(...Object.keys(pairs).map((k) => k.length));
  for (const [key, value] of Object.entries(pairs)) {
    console.log(`${pad(key, maxKey)}  ${value}`);
  }
}

export function renderError(code: string, message: string, hints: string[] = []): void {
  console.error(`error: ${message}`);
  console.error(`code: ${code}`);
  if (hints.length > 0) {
    hints.forEach((h, i) => console.error(`help[${i + 1}]: ${h}`));
  }
}
