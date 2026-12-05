import { RelayClient, resolveConfig } from "../client.js";
import { renderList, renderJson, renderOk, renderError } from "../render.js";
import { execSync } from "node:child_process";

export async function keysList(opts: Record<string, unknown>): Promise<void> {
  const config = resolveConfig(opts);
  const client = new RelayClient(config);
  const { items } = await client.list<Record<string, unknown>>("host-keys");
  const json = opts.json as boolean;
  if (json) {
    renderJson(items);
    return;
  }
  renderList(
    items.map((k) => ({
      name: k.metadata?.name ?? "",
      hostId: k.spec?.hostId ?? "",
      accountId: k.spec?.accountId ?? "",
      kind: k.spec?.valueFrom?.kind ?? "",
      id: k.id ?? "",
    })),
    [
      { key: "name", header: "NAME", width: 25 },
      { key: "kind", header: "KIND", width: 10 },
      { key: "hostId", header: "HOST ID", width: 36 },
      { key: "id", header: "KEY ID", width: 36 },
    ]
  );
}

interface BwsKeyMapping {
  bwsKey: string;
  providerName: string;
  hostBaseURL: string;
}

const BWS_KEY_MAP: BwsKeyMapping[] = [
  { bwsKey: "ANTHROPIC_KEY", providerName: "anthropic", hostBaseURL: "https://api.anthropic.com" },
  { bwsKey: "OPENAI_API_KEY", providerName: "openai", hostBaseURL: "https://api.openai.com" },
  { bwsKey: "GOOGLE_API_KEY", providerName: "google-ai-studio", hostBaseURL: "https://generativelanguage.googleapis.com/v1beta/openai" },
  { bwsKey: "ZHIPU_API_KEY_PLAN", providerName: "zai", hostBaseURL: "https://api.z.ai/api/paas/v4" },
];

export async function keysSync(opts: Record<string, unknown>, cmdOpts: Record<string, unknown>): Promise<void> {
  const fromBws = cmdOpts.fromBws as boolean;
  const dryRun = cmdOpts.dryRun as boolean;

  if (!fromBws) {
    renderError("MISSING_FLAG", "--from-bws is required", [
      "Use: relay-axi keys sync --from-bws",
      "This harvests provider keys from BWS vault and seeds them into relay as stored (encrypted) keys",
    ]);
    process.exit(2);
  }

  const config = resolveConfig(opts);
  const client = new RelayClient(config);

  console.log("Harvesting keys from BWS via load-keys.sh...");
  const envOutput = execSync('zsh -lc \'for k in ANTHROPIC_KEY OPENAI_API_KEY GOOGLE_API_KEY ZHIPU_API_KEY_PLAN; do printf "%s=%s\\n" "$k" "${(P)k}"; done\'', { encoding: "utf-8", timeout: 15000 });
  const envVars: Record<string, string> = {};
  for (const line of envOutput.trim().split("\n")) {
    const idx = line.indexOf("=");
    if (idx > 0) {
      const key = line.slice(0, idx);
      const value = line.slice(idx + 1);
      if (value) envVars[key] = value;
    }
  }

  const found = BWS_KEY_MAP.filter((m) => envVars[m.bwsKey]);
  const missing = BWS_KEY_MAP.filter((m) => !envVars[m.bwsKey]);

  if (missing.length > 0) {
    console.log(`warning: ${missing.length} key(s) not found in environment: ${missing.map((m) => m.bwsKey).join(", ")}`);
  }
  if (found.length === 0) {
    renderError("NO_KEYS", "No BWS keys found in environment", [
      "Ensure load-keys.sh sources successfully and the keys exist in the BWS project",
    ]);
    process.exit(1);
  }

  console.log(`Found ${found.length} key(s): ${found.map((m) => `${m.bwsKey}→${m.providerName}`).join(", ")}`);

  const { items: hosts } = await client.list<Record<string, unknown>>("hosts");
  const { items: accounts } = await client.list<Record<string, unknown>>("accounts");
  const { items: existingKeys } = await client.list<Record<string, unknown>>("host-keys");
  const { items: pools } = await client.list<Record<string, unknown>>("pools");

  for (const mapping of found) {
    const host = hosts.find((h) => h.metadata?.name === mapping.providerName || h.spec?.baseURL === mapping.hostBaseURL);
    if (!host) {
      console.log(`skip: ${mapping.providerName} — host not found in relay catalog`);
      continue;
    }

    let account = accounts.find((a) => a.spec?.hostId === host.id);
    if (!account && !dryRun) {
      console.log(`Creating account for ${mapping.providerName}...`);
      account = await client.create("accounts", {
        metadata: { name: `${mapping.providerName}-acct` },
        spec: { hostId: host.id },
      });
    } else if (!account) {
      console.log(`[dry-run] Would create account for ${mapping.providerName}`);
      continue;
    }

    const existingKey = existingKeys.find((k) => k.spec?.accountId === account?.id);
    if (existingKey && !dryRun) {
      console.log(`Updating key for ${mapping.providerName}...`);
      await client.update("host-keys", existingKey.id, {
        metadata: { name: `${mapping.providerName}-key` },
        spec: {
          accountId: account.id,
          valueFrom: { kind: "stored" },
          value: envVars[mapping.bwsKey],
        },
      });
    } else if (!existingKey && !dryRun) {
      console.log(`Creating key for ${mapping.providerName}...`);
      await client.create("host-keys", {
        metadata: { name: `${mapping.providerName}-key` },
        spec: {
          accountId: account.id,
          valueFrom: { kind: "stored" },
          value: envVars[mapping.bwsKey],
        },
      });
    } else {
      console.log(`[dry-run] Would ${existingKey ? "update" : "create"} key for ${mapping.providerName}`);
    }

    let pool = pools.find((p) => p.spec?.hostId === host.id);
    if (!pool && !dryRun) {
      console.log(`Creating pool for ${mapping.providerName}...`);
      pool = await client.create("pools", {
        metadata: { name: `${mapping.providerName}-pool` },
        spec: { hostId: host.id },
      });
    }
  }

  if (dryRun) {
    renderOk("dry-run complete — no changes made");
  } else {
    renderOk(`synced ${found.length} key(s) from BWS to relay`);
  }
}
