import { expect, type APIRequestContext } from '@playwright/test';
import { CITY, SEED, SITUATION } from './config';

export type Sandbox = { sandboxId: string; sandboxToken: string };

/** Creates/deletes sandboxes. Retries on 429 because the public server rate-limits creation. */
export class SandboxClient {
  constructor(private readonly api: APIRequestContext) {}

  async create(): Promise<Sandbox> {
    for (let attempt = 0; attempt < 6; attempt++) {
      const res = await this.api.post('/playground-api/sandbox', {
        data: { city: CITY, situation: SITUATION, seed: SEED, clock: { paused: true } },
      });
      if (res.status() === 429) { await new Promise((r) => setTimeout(r, 5_000 * (attempt + 1))); continue; }
      expect(res.status(), await res.text()).toBe(201);
      const body = await res.json();
      return { sandboxId: body.sandboxId, sandboxToken: body.sandboxToken };
    }
    throw new Error('Sandbox creation stayed rate limited (429)');
  }

  async delete(s: Sandbox) {
    await this.api.delete('/playground-api/sandbox', { headers: { 'x-sandbox-token': s.sandboxToken } });
  }
}
