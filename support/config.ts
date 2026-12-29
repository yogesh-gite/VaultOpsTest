/** Single place for environment-driven settings and demo data. */
export const PASSWORD = 'Sandbox@123';

export const USERS = [
  'noc', 'dispatcher', 'crew.lead1', 'crew.officer1', 'crew.lead2', 'crew.officer2',
  'security', 'auditor', 'test_simulator',
] as const;
export type Username = (typeof USERS)[number];

export type City = 'NGP' | 'PUN' | 'MUM';
export type Situation = 'calm' | 'busy' | 'trouble';

export const CITY = (process.env.CITY ?? 'NGP').toUpperCase() as City;
export const SITUATION = (process.env.SITUATION ?? 'calm') as Situation;
export const SEED = 42;

/** A real ATM id for the chosen city (every city has at least 25 ATMs). */
export const atmId = (n: number, city: City = CITY) => `ATM-${city}-${String(n).padStart(3, '0')}`;

/** Same rule as the app: on its own subdomain the playground runs at the root, elsewhere under /playground. */
const HOST = new URL(process.env.BASE_URL ?? 'http://localhost:5173').hostname;
const PG_BASE = /^playground(-dev)?\./.test(HOST) ? '' : '/playground';

export const ROUTES = {
  hub: PG_BASE || '/',
  login: `${PG_BASE}/vaultops/login`,
  command: `${PG_BASE}/vaultops/command`,
  controlRoom: `${PG_BASE}/vaultops/control-room`,
  refill: `${PG_BASE}/vaultops/refill`,
  security: `${PG_BASE}/vaultops/security`,
  audit: `${PG_BASE}/vaultops/audit`,
} as const;

export const FAULTS = {
  NETWORK_DOWN: { label: /Network down/i, atmState: 'OUT_OF_SERVICE' },
  CASSETTE_JAM: { label: /Cassette jam/i, atmState: 'OUT_OF_SERVICE' },
  CAMERA_OFFLINE: { label: /Camera offline/i },
  DOOR_SENSOR_STUCK: { label: /Door sensor stuck/i },
  TEMP_HIGH: { label: /Temperature high/i },
} as const;
export type FaultType = keyof typeof FAULTS;

export type SecurityEvent = 'UNAUTHORIZED_DOOR_OPEN' | 'VIBRATION_TAMPER' | 'SKIMMER_REPORTED' | 'CAMERA_LOST';

/** Where each demo user lands after login or a role switch. */
export const LANDING: Record<Username, RegExp> = {
  noc: /\/vaultops\/command/,
  dispatcher: /\/vaultops\/refill/,
  'crew.lead1': /\/vaultops\/crew/,
  'crew.officer1': /\/vaultops\/crew/,
  'crew.lead2': /\/vaultops\/crew/,
  'crew.officer2': /\/vaultops\/crew/,
  security: /\/vaultops\/security/,
  auditor: /\/vaultops\/audit/,
  test_simulator: /\/vaultops\/control-room/,
};

export type Area = 'command' | 'refill' | 'crew' | 'security' | 'audit' | 'scanner' | 'control-room' | 'inbox';

const CREW_AREAS: Area[] = ['crew', 'audit', 'inbox'];
/** Areas each demo user may open ("Access Matrix" sheet of the test case workbook). */
export const ACCESS: Record<Username, Area[]> = {
  noc: ['command', 'refill', 'security', 'audit', 'scanner', 'inbox'],
  dispatcher: ['command', 'refill', 'audit', 'scanner', 'inbox'],
  'crew.lead1': CREW_AREAS,
  'crew.officer1': CREW_AREAS,
  'crew.lead2': CREW_AREAS,
  'crew.officer2': CREW_AREAS,
  security: ['command', 'security', 'audit', 'inbox'],
  auditor: ['command', 'refill', 'security', 'audit', 'scanner', 'inbox'],
  test_simulator: ['command', 'refill', 'crew', 'security', 'audit', 'scanner', 'control-room', 'inbox'],
};
