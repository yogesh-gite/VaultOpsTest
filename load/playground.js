/**
 * Staged load test for the VaultOps playground home page (k6). Only run it against a site you own.
 *   k6 run load/playground.js              full run, about 4 minutes, up to 200 virtual users
 *   k6 run -e SMOKE=1 load/playground.js   10-second check with 1 user
 *
 * Users request the compressed home page only, so the tester's own bandwidth is not what gets measured.
 * A slow steady API call and a check on the main site (same server) run alongside. The run stops by
 * itself when over 5% of requests fail, p95 passes 3 s, or the main site starts failing.
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

const SITE = __ENV.TARGET || 'http://localhost:5173'; // set TARGET to a site you own before running
const MAIN_SITE = __ENV.MAIN_SITE || SITE; // a second site on the same host to watch; defaults to TARGET
const SMOKE = __ENV.SMOKE === '1';
const TOTAL = SMOKE ? '10s' : '3m55s';

const stages = {
  smoke: { executor: 'constant-vus', vus: 1, duration: '10s' },
  normal: { executor: 'constant-vus', vus: 20, duration: '1m', startTime: '10s', gracefulStop: '5s' },
  stress: {
    executor: 'ramping-vus', startVUs: 20, startTime: '1m15s', gracefulRampDown: '5s', gracefulStop: '5s',
    stages: [{ duration: '60s', target: 100 }, { duration: '60s', target: 100 }],
  },
  spike: {
    executor: 'ramping-vus', startVUs: 0, startTime: '3m20s', gracefulRampDown: '5s', gracefulStop: '5s',
    stages: [{ duration: '5s', target: 200 }, { duration: '25s', target: 200 }],
  },
};

const scenarios = {
  // 4 per second stays under the API's limit of 600 requests a minute per visitor.
  api: { executor: 'constant-arrival-rate', rate: 4, timeUnit: '1s', duration: TOTAL, preAllocatedVUs: 15, exec: 'api' },
  mainsite: { executor: 'constant-arrival-rate', rate: 1, timeUnit: '5s', duration: TOTAL, preAllocatedVUs: 3, exec: 'mainSite' },
};
const thresholds = {
  'http_req_failed{scenario:mainsite}': [{ threshold: 'rate<0.2', abortOnFail: true, delayAbortEval: '15s' }],
  'http_req_duration{scenario:mainsite}': ['p(95)<3000'],
};
for (const name of SMOKE ? ['smoke'] : Object.keys(stages)) scenarios[name] = { ...stages[name], exec: 'home' };
for (const name of Object.keys(scenarios).filter((n) => n !== 'mainsite')) {
  thresholds[`http_req_failed{scenario:${name}}`] = [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '10s' }];
  thresholds[`http_req_duration{scenario:${name}}`] = [{ threshold: 'p(95)<3000', abortOnFail: true, delayAbortEval: '10s' }];
  thresholds[`http_reqs{scenario:${name}}`] = ['count>=0']; // only to show each stage in the summary
}

export const options = { scenarios, thresholds, summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'] };

const get = (url) => http.get(url, { timeout: '15s', headers: { 'Accept-Encoding': 'gzip' } });

/** Counts each status in the summary, so rate limiting (429) is not mistaken for a crash (5xx). */
const ok = (what, r) => check(r, {
  [`${what}: 200`]: (x) => x.status === 200,
  [`${what}: not rate limited`]: (x) => x.status !== 429 && x.status !== 403,
  [`${what}: no server error or timeout`]: (x) => x.status > 0 && x.status < 500,
});

export function home() {
  ok('home', get(`${SITE}/`));
  sleep(0.5 + Math.random() * 0.5);
}
export function api() { ok('api', get(`${SITE}/playground-api/health`)); }
export function mainSite() { ok('main site', get(`${MAIN_SITE}/`)); }
