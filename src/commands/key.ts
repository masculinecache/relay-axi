import { RelayClient, resolveConfig } from "../client.js";
import { renderError } from "../render.js";

export async function keyCreate(opts: Record<string, unknown>, cmdOpts: Record<string, unknown>): Promise<void> {
  const principal = cmdOpts.principal as string;
  const name = cmdOpts.name as string;

  if (!principal) {
    renderError("NO_PRINCIPAL", "--principal <user-id> is required", [
      "Find the user ID with: curl -s -H 'Authorization: Bearer $RELAY_ADMIN_TOKEN' $RELAY_ADMIN_URL/api/users | jq",
    ]);
    process.exit(2);
  }

  const config = resolveConfig(opts);
  const client = new RelayClient(config);

  const { items: users } = await client.list<Record<string, unknown>>("users");
  const user = users.find((u) => u.id === principal || u.metadata?.name === principal);
  if (!user) {
    renderError("USER_NOT_FOUND", `User not found: ${principal}`, [
      "List users with: relay-axi keys list (or curl /api/users)",
    ]);
    process.exit(1);
  }

  const userId = user.id as string;

  const { items: accounts } = await client.list<Record<string, unknown>>("accounts");
  const userAccount = accounts.find((a) => {
    const principalRef = a.spec?.principal;
    return principalRef?.id === userId || principalRef?.kind === "user" && principalRef?.id === userId;
  });

  if (!userAccount) {
    renderError("NO_ACCOUNT", `No account found for user ${principal}`, [
      "The user needs a personal account before a relay key can be created",
      "Create one via: POST /api/accounts with the user's ID as principal",
    ]);
    process.exit(1);
  }

  const result = await client.create("keys", {
    metadata: { name },
    spec: {
      principal: { kind: "user", id: userId },
      accountId: userAccount.id,
    },
  }) as Record<string, unknown>;

  const plaintext = (result as { spec?: { plaintext?: string } }).spec?.plaintext;
  if (plaintext) {
    console.log(`key: ${name}`);
    console.log(`id: ${result.id ?? ""}`);
    console.log(`plaintext: ${plaintext}`);
    console.log("\nWARNING: This plaintext will not be shown again. Store it securely.");
  } else {
    console.log(`key: ${name}`);
    console.log(`id: ${result.id ?? ""}`);
  }
}
