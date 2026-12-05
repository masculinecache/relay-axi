import { RelayClient, resolveConfig } from "../client.js";
import { renderList, renderJson } from "../render.js";

export async function providersList(opts: Record<string, unknown>): Promise<void> {
  const config = resolveConfig(opts);
  const client = new RelayClient(config);
  const { items } = await client.list<Record<string, unknown>>("providers");
  const json = opts.json as boolean;
  if (json) {
    renderJson(items);
    return;
  }
  renderList(
    items.map((p) => ({
      name: p.metadata?.name ?? "",
      id: p.id ?? "",
      baseURL: p.spec?.baseURL ?? "",
    })),
    [
      { key: "name", header: "NAME", width: 25 },
      { key: "baseURL", header: "BASE URL", width: 50 },
      { key: "id", header: "ID", width: 36 },
    ]
  );
}
