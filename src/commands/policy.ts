import { RelayClient, resolveConfig } from "../client.js";
import { renderList, renderJson, renderError } from "../render.js";

export async function policyApply(opts: Record<string, unknown>, action: string | undefined): Promise<void> {
  if (action === "list") {
    const config = resolveConfig(opts);
    const client = new RelayClient(config);
    const { items } = await client.list<Record<string, unknown>>("policies");
    const json = opts.json as boolean;
    if (json) {
      renderJson(items);
      return;
    }
    renderList(
      items.map((p) => ({
        name: p.metadata?.name ?? "",
        models: Array.isArray(p.spec?.models) ? p.spec.models.length : 0,
        pools: Array.isArray(p.spec?.poolIds) ? p.spec.poolIds.length : 0,
        id: p.id ?? "",
      })),
      [
        { key: "name", header: "NAME", width: 30 },
        { key: "models", header: "MODELS", width: 8 },
        { key: "pools", header: "POOLS", width: 8 },
        { key: "id", header: "ID", width: 36 },
      ]
    );
    return;
  }

  if (action === "apply") {
    renderError("NOT_IMPLEMENTED", "policy apply from manifests is not yet implemented", [
      "Use the relay admin API directly for now: POST /api/policies",
      "Declarative YAML sync will be added in a future release",
    ]);
    process.exit(1);
  }

  renderError("MISSING_ACTION", "Specify 'list' or 'apply'", [
    "relay-axi policy list           List all policies",
    "relay-axi policy apply -f dir   Apply manifests from a directory (not yet implemented)",
  ]);
  process.exit(2);
}
