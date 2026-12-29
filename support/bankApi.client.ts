import { expect, type APIRequest, type APIRequestContext, type APIResponse } from '@playwright/test';
import { PASSWORD, type Username } from './config';
import type { Sandbox } from './sandbox.client';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type CallOptions = { as?: Username; data?: unknown };

const TOKEN_REUSE_MS = 20 * 60_000; // tokens last 30 minutes

/** The bank's REST API inside one sandbox. Returns raw responses so tests can assert on status and body. */
export class BankApiClient {
  private context?: APIRequestContext;
  private readonly tokens = new Map<Username, { value: string; at: number }>();

  constructor(
    private readonly request: APIRequest,
    private readonly baseURL: string,
    private readonly sandbox: Sandbox,
  ) {}

  private newContext() {
    return this.request.newContext({ baseURL: this.baseURL, extraHTTPHeaders: { 'x-sandbox-token': this.sandbox.sandboxToken } });
  }

  /** Call `/playground-api{path}`; without `as` the call is anonymous. */
  async call(method: Method, path: string, { as, data }: CallOptions = {}): Promise<APIResponse> {
    const headers: Record<string, string> = as ? { authorization: `Bearer ${await this.tokenFor(as)}` } : {};
    this.context ??= await this.newContext();
    return this.context.fetch(`/playground-api${path}`, { method, data, headers });
  }

  /** GET that must succeed; returns the parsed body. */
  async getJson(path: string, as?: Username) {
    const res = await this.call('GET', path, { as });
    expect(res.status(), `${path}: ${await res.text()}`).toBe(200);
    return res.json();
  }

  /**
   * POST /auth/login with any body. The host answers 429 to quick bursts of logins; that is about our
   * pace, not the behaviour under test, so wait and try again.
   */
  async login(data: Record<string, unknown>): Promise<{ status: number; body: any }> {
    for (let attempt = 1; ; attempt++) {
      const ctx = await this.newContext(); // own context: a login sets a session cookie
      try {
        const res = await ctx.post('/playground-api/vaultops/auth/login', { data });
        if (res.status() !== 429) return { status: res.status(), body: await res.json() };
      } finally {
        await ctx.dispose();
      }
      if (attempt === 4) throw new Error('Login stayed rate limited (429)');
      await new Promise((r) => setTimeout(r, 5_000 * attempt));
    }
  }

  async tokenFor(user: Username): Promise<string> {
    const known = this.tokens.get(user);
    if (known && Date.now() - known.at < TOKEN_REUSE_MS) return known.value;
    const { status, body } = await this.login({ username: user, password: PASSWORD });
    expect(status, `login as ${user}`).toBe(200);
    this.tokens.set(user, { value: body.token, at: Date.now() });
    return body.token;
  }

  async dispose() { await this.context?.dispose(); }
}
