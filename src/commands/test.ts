import { RelayClient, resolveConfig } from "../client.js";
import { renderList, renderJson, renderError } from "../render.js";

export async function testAll(opts: Record<string, unknown>, cmdOpts: Record<string, unknown>): Promise<void> {
  const config = resolveConfig(opts);
  const client = new RelayClient(config);
  const json = opts.json as boolean;
  const relayKey = (cmdOpts.key as string) || process.env.RELAY_KEY || "";

  const live = await client.livez();
  const ready = await client.healthz();
  if (!live) {
    renderError("UNREACHABLE", "Relay inference API is not responding", [
      `Check that relay is running and ${config.inferenceUrl}/livez returns 200`,
    ]);
    process.exit(1);
  }
  if (!ready) {
    renderError("NOT_READY", "Relay is live but not ready (healthcheck failed)", [
      "Check relay logs — catalog or database may still be loading",
    ]);
    process.exit(1);
  }

  const model = cmdOpts.model as string | undefined;
  if (model) {
    if (!relayKey) {
      renderError("NO_KEY", "RELAY_KEY is not set", ["Set RELAY_KEY env var or pass --key <relay-key>"]);
      process.exit(1);
    }
    const result = await client.inference(model, relayKey, "Say hello in one word.", 10);
    if (json) {
      renderJson(result);
    } else {
      const status = result.ok ? "PASS" : "FAIL";
      console.log(`${status}  ${result.model}  ${result.latencyMs}ms${result.error ? `  ${result.error}` : ""}`);
    }
    process.exit(result.ok ? 0 : 1);
  }

  if (cmdOpts.all) {
    if (!relayKey) {
      renderError("NO_KEY", "RELAY_KEY is not set", ["Set RELAY_KEY env var or pass --key <relay-key>"]);
      process.exit(1);
    }

    const { items: policies } = await client.list<Record<string, unknown>>("policies");
    const { items: pools } = await client.list<Record<string, unknown>>("pools");
    const { items: hostKeys } = await client.list<Record<string, unknown>>("host-keys");

    const providersWithKeys = new Set<string>();
    for (const key of hostKeys) {
      const accountId = key.spec?.accountId as string;
      const { items: accounts } = await client.list<Record<string, unknown>>("accounts");
      const account = accounts.find((a) => a.id === accountId);
      if (account) {
        const hostId = account.spec?.hostId as string;
        const { items: hosts } = await client.list<Record<string, unknown>>("hosts");
        const host = hosts.find((h) => h.id === hostId);
        if (host) {
          providersWithKeys.add(host.metadata?.name as string);
        }
      }
    }

    const { items: hosts } = await client.list<Record<string, unknown>>("hosts");
    const { items: models } = await client.list<Record<string, unknown>>("models");

    const results: { ok: boolean; model: string; latencyMs: number; error?: string }[] = [];
    for (const hostName of providersWithKeys) {
      const hostModels = models.filter((m) => {
        const bindings = m.spec?.hostBindings as Record<string, unknown>[] | undefined;
        return Array.isArray(bindings) && bindings.some((b) => {
          const hostId = b.hostId as string;
          const host = hosts.find((h) => h.id === hostId);
          return host?.metadata?.name === hostName;
        });
      });
      if (hostModels.length === 0) continue;
      const testModel = hostModels[0];
      const modelName = testModel.metadata?.name as string;
      const result = await client.inference(modelName, relayKey, "Say hello in one word.", 10);
      results.push(result);
    }

    if (json) {
      renderJson(results);
    } else {
      renderList(
        results.map((r) => ({
          status: r.ok ? "PASS" : "FAIL",
          model: r.model,
          latency: `${r.latencyMs}ms`,
          error: r.error ?? "",
        })),
        [
          { key: "status", header: "STATUS", width: 8 },
          { key: "model", header: "MODEL", width: 30 },
          { key: "latency", header: "LATENCY", width: 10 },
          { key: "error", header: "ERROR", width: 40 },
        ]
      );
    }
    const failures = results.filter((r) => !r.ok).length;
    process.exit(failures > 0 ? 1 : 0);
  }

  renderError("MISSING_FLAG", "Specify --all or --model <model>", [
    "relay-axi test --all          Test all providers with seeded keys",
    "relay-axi test --model <name>  Test a specific model",
  ]);
  process.exit(2);
}
