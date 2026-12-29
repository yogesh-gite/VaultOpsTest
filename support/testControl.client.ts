import { expect, type APIRequestContext } from '@playwright/test';
import type { Sandbox } from './sandbox.client';

/** Test Control API for one sandbox (sandbox-token header, independent of who is logged in). */
export class TestControlClient {
  constructor(private readonly api: APIRequestContext, private readonly sandbox: Sandbox) {}
  private get headers() { return { 'x-sandbox-token': this.sandbox.sandboxToken }; }

  async post(path: string, data: unknown = {}) {
    const r = await this.api.post(`/playground-api/vaultops/test/${path}`, { data, headers: this.headers });
    expect(r.ok(), `${path}: ${await r.text()}`).toBeTruthy();
    return r.json();
  }
  async get(path: string) {
    const r = await this.api.get(`/playground-api/vaultops/test/${path}`, { headers: this.headers });
    expect(r.ok(), `${path}: ${await r.text()}`).toBeTruthy();
    return r.json();
  }
  injectFault(atmId: string, fault: string) { return this.post('faults', { atmId, fault, action: 'inject' }); }
  clearFaults(atmId: string) { return this.post('faults/clear', { atmId }); }
  setCash(atmId: string, percent: number) { return this.post(`atm/${atmId}/cash`, { percent }); }
  state() { return this.get('state'); }
}
