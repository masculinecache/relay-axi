#!/usr/bin/env node

import { Command } from "commander";
import { providersList } from "./commands/providers.js";
import { keysList, keysSync } from "./commands/keys.js";
import { poolsList } from "./commands/pools.js";
import { policyApply } from "./commands/policy.js";
import { testAll } from "./commands/test.js";
import { initCommand } from "./commands/init.js";
import { keyCreate } from "./commands/key.js";
import { renderError } from "./render.js";

const program = new Command();

program
  .name("relay-axi")
  .description("Agent-ergonomic Wyolet Relay CLI — BWS key seeding, provider management, pool/policy sync, connectivity testing")
  .version("0.1.0")
  .option("--admin-url <url>", "relay admin API URL", process.env.RELAY_ADMIN_URL || "http://localhost:8081")
  .option("--inference-url <url>", "relay inference API URL", process.env.RELAY_INFERENCE_URL || "http://localhost:8082")
  .option("--token <token>", "relay admin bearer token", process.env.RELAY_ADMIN_TOKEN || "")
  .option("--json", "output raw JSON");

program
  .command("providers")
  .description("List catalog providers")
  .action(async () => {
    try {
      await providersList(program.opts());
    } catch (err) {
      handleError(err);
    }
  });

const keysCmd = program.command("keys").description("Manage host keys");
keysCmd
  .command("list")
  .description("List host keys")
  .action(async () => {
    try {
      await keysList(program.opts());
    } catch (err) {
      handleError(err);
    }
  });
keysCmd
  .command("sync")
  .description("Sync provider keys from BWS vault into relay (stored, encrypted)")
  .option("--from-bws", "harvest keys from BWS using load-keys.sh")
  .option("--dry-run", "show what would be synced without making changes")
  .action(async (opts) => {
    try {
      await keysSync(program.opts(), opts);
    } catch (err) {
      handleError(err);
    }
  });

program
  .command("pools")
  .description("List key pools")
  .action(async () => {
    try {
      await poolsList(program.opts());
    } catch (err) {
      handleError(err);
    }
  });

program
  .command("policy")
  .description("Manage routing policies")
  .argument("[action]", "apply | list")
  .option("-f, --file <dir>", "manifests directory")
  .action(async (action) => {
    try {
      await policyApply(program.opts(), action);
    } catch (err) {
      handleError(err);
    }
  });

program
  .command("test")
  .description("Test relay connectivity")
  .option("--all", "test all providers with seeded keys")
  .option("--model <model>", "test a specific model")
  .option("--key <relay-key>", "relay key for inference test (env: RELAY_KEY)")
  .action(async (opts) => {
    try {
      await testAll(program.opts(), opts);
    } catch (err) {
      handleError(err);
    }
  });

program
  .command("init")
  .description("Init container mode: harvest BWS keys, seed relay via API, verify health, exit")
  .option("--bws-project <id>", "BWS project ID", process.env.BWS_PROJECT_ID || "")
  .option("--dry-run", "show what would be seeded without making changes")
  .action(async (opts) => {
    try {
      await initCommand(program.opts(), opts);
    } catch (err) {
      handleError(err);
    }
  });

const keyCmd = program.command("key").description("Manage relay keys");
keyCmd
  .command("create")
  .description("Create a relay key for a principal")
  .option("--principal <id>", "user ID for the relay key principal")
  .option("--name <name>", "relay key name", "fleet-key")
  .action(async (opts) => {
    try {
      await keyCreate(program.opts(), opts);
    } catch (err) {
      handleError(err);
    }
  });

function handleError(err: unknown): void {
  if (err instanceof Error && "code" in err) {
    const e = err as { code: string; message: string; help?: string[] };
    renderError(e.code, e.message, e.help || []);
  } else {
    renderError("UNKNOWN", String(err));
  }
  process.exit(1);
}

program.parse();
