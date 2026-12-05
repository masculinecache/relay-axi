import { RelayClient, resolveConfig } from "../client.js";
import { renderList, renderJson } from "../render.js";

export async function poolsList(opts: Record<string, unknown>): Promise<void> {
  const config = resolveConfig(opts);
  const client = new RelayClient(config);
  const { items } = await client.list<Record<string, unknown>>("pools");
  const json = opts.json as boolean;
  if (json) {
    renderJson(items);
    return;
  }
  renderList(
    items.map((p) => ({
      name: p.metadata?.name ?? "",
      hostId: p.spec?.hostId ?? "",
      keys: Array.isArray(p.spec?.credentialIds) ? (p.spec.credentialIds as string[]).length : 0,
      id: p.id ?? "",
    })),
    [
      { key: "name", header: "NAME", width: 25 },
      { key: "keys", header: "KEYS", width: 5 },
      { key: "hostId", header: "HOST ID", width: 36 },
      { key: "id", header: "POOL ID", width: 36 },
    ]
  );
}
