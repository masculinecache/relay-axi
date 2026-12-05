import { renderOk, renderError } from "../render.js";

export async function initCommand(opts: Record<string, unknown>, cmdOpts: Record<string, unknown>): Promise<void> {
  const dryRun = cmdOpts.dryRun as boolean;
  const bwsProject = cmdOpts.bwsProject as string;

  if (!bwsProject && !process.env.BWS_PROJECT_ID) {
    renderError("NO_BWS_PROJECT", "BWS project ID is required", [
      "Pass --bws-project <id> or set BWS_PROJECT_ID env var",
      "The phillias BWS project ID is fe9eea09-9eaf-45e6-a72f-b45e0150b29d",
    ]);
    process.exit(2);
  }

  console.log("relay-axi init — init container mode");
  console.log("This command performs the full initialization sequence:");
  console.log("  1. Harvest provider keys from BWS via load-keys.sh");
  console.log("  2. Seed keys into relay via admin API (stored, encrypted in PG)");
  console.log("  3. Verify relay health (/livez, /healthz)");
  console.log("  4. Exit (suitable for Docker Compose depends_on)");
  console.log("");

  if (dryRun) {
    console.log("[dry-run] Would harvest from BWS project:", bwsProject || process.env.BWS_PROJECT_ID);
    renderOk("dry-run complete — no changes made");
    return;
  }

  renderError("NOT_IMPLEMENTED", "init container mode is not yet implemented", [
    "Use 'relay-axi keys sync --from-bws' for the key seeding step",
    "init will bundle harvest + seed + health check + exit for Docker Compose depends_on",
  ]);
  process.exit(1);
}
