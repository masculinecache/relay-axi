export interface RelayConfig {
  adminUrl: string;
  inferenceUrl: string;
  token: string;
}

export interface ListResponse<T> {
  items: T[];
  total: number;
}

export class RelayError extends Error {
  code: string;
  help: string[];
  constructor(code: string, message: string, help: string[] = []) {
    super(message);
    this.code = code;
    this.help = help;
  }
}

export function resolveConfig(opts: Record<string, unknown>): RelayConfig {
  const adminUrl = (opts.adminUrl as string) || process.env.RELAY_ADMIN_URL || "http://localhost:8081";
  const inferenceUrl = (opts.inferenceUrl as string) || process.env.RELAY_INFERENCE_URL || "http://localhost:8082";
  const token = (opts.token as string) || process.env.RELAY_ADMIN_TOKEN || "";
  if (!token) {
    throw new RelayError(
      "NO_TOKEN",
      "RELAY_ADMIN_TOKEN is not set",
      [
        "Set RELAY_ADMIN_TOKEN env var (the admin bearer token for relay control API)",
        "Or pass --token <token> on the command line",
      ]
    );
  }
  return { adminUrl, inferenceUrl, token };
}

async function request(
  config: RelayConfig,
  method: string,
  path: string,
  body?: unknown
): Promise<unknown> {
  const url = `${config.adminUrl}${path}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.token}`,
    "Content-Type": "application/json",
  };
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (res.status === 401) {
    throw new RelayError("AUTH_FAILED", `Authentication failed (${res.status})`, [
      "Verify RELAY_ADMIN_TOKEN matches the relay admin token",
      "Check that the relay admin API is reachable",
    ]);
  }
  if (res.status === 404) {
    throw new RelayError("NOT_FOUND", `Resource not found: ${path}`, []);
  }
  if (!res.ok) {
    let detail = text;
    try {
      const j = JSON.parse(text);
      detail = j.error || j.message || text;
    } catch {
      // keep raw text
    }
    throw new RelayError("API_ERROR", `${method} ${path} failed (${res.status}): ${detail}`, []);
  }
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export class RelayClient {
  constructor(private config: RelayConfig) {}

  async list<T>(resource: string): Promise<ListResponse<T>> {
    return (await request(this.config, "GET", `/api/${resource}`)) as ListResponse<T>;
  }

  async get<T>(resource: string, ref: string): Promise<T> {
    return (await request(this.config, "GET", `/api/${resource}/${ref}`)) as T;
  }

  async create<T>(resource: string, body: unknown): Promise<T> {
    return (await request(this.config, "POST", `/api/${resource}`, body)) as T;
  }

  async update<T>(resource: string, id: string, body: unknown): Promise<T> {
    return (await request(this.config, "PUT", `/api/${resource}/by-id/${id}`, body)) as T;
  }

  async delete(resource: string, id: string): Promise<void> {
    await request(this.config, "DELETE", `/api/${resource}/by-id/${id}`);
  }

  async inference(model: string, relayKey: string, prompt: string, maxTokens = 50): Promise<{ ok: boolean; model: string; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      const res = await fetch(`${this.config.inferenceUrl}/opencode/v1/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${relayKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          max_tokens: maxTokens,
          stream: false,
        }),
      });
      const latencyMs = Date.now() - start;
      if (!res.ok) {
        const text = await res.text();
        return { ok: false, model, latencyMs, error: `${res.status}: ${text.slice(0, 200)}` };
      }
      return { ok: true, model, latencyMs };
    } catch (err) {
      return { ok: false, model, latencyMs: Date.now() - start, error: String(err) };
    }
  }

  async healthz(): Promise<boolean> {
    try {
      const res = await fetch(`${this.config.inferenceUrl}/healthz`);
      return res.ok;
    } catch {
      return false;
    }
  }

  async livez(): Promise<boolean> {
    try {
      const res = await fetch(`${this.config.inferenceUrl}/livez`);
      return res.ok;
    } catch {
      return false;
    }
  }
}
