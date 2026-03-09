// ─── Types ───────────────────────────────────────────────────────────────────

export type MeterType = '3phase' | '1phase';

export type FaultType =
  | 'Burnt'
  | 'Slow'
  | 'Wash Display'
  | 'Visible Reading'
  | 'Blur LCD'
  | 'Date & Time Upset'
  | 'Software Malfunction'
  | 'EPROM Damage'
  | 'Theft'
  | 'Missing'
  | 'Mismatch'
  | 'EOL'
  | 'Damaged'
  | 'Other';

export const FAULT_TYPES: FaultType[] = [
  'Burnt', 'Slow', 'Wash Display', 'Visible Reading', 'Blur LCD',
  'Date & Time Upset', 'Software Malfunction', 'EPROM Damage',
  'Theft', 'Missing', 'Mismatch', 'EOL', 'Damaged', 'Other',
];

export const TARIFF_TYPES = ['Domestic', 'Commercial', 'Industrial', 'Agricultural', 'Street Light', 'Other'];

export const METER_MAKES = ['Hexing', 'Wasion', 'Linyang', 'Holley', 'Genus', 'HPL', 'Landis+Gyr', 'Other'];

export const SUB_DIVISIONS = [
  'Sub Division A', 'Sub Division B', 'Sub Division C', 'Sub Division D', 'Sub Division E',
];

export interface ThreePhaseReadings {
  mcoPeakKwh: number;
  mcoOffPeakKwh: number;
  meterPeakKwh: number;
  meterOffPeakKwh: number;
  recoveredPeak: number;
  recoveredOffPeak: number;
  recoveredTotal: number;
}

export interface OnePhaseReadings {
  readingOnMCO: number;
  readingOnMeter: number;
  difference: number;
}

export interface MeterRecord {
  id: string;
  sNo: string;
  meterType: MeterType;
  subDivision: string;
  acNo: string;
  consumerName: string;
  tariff: string;
  meterNo: string;
  make: string;
  mcoNo: string;
  date: string;
  faultType: FaultType;
  meterStatus: string;
  technicalRemarks: string;
  readings3Phase?: ThreePhaseReadings;
  readings1Phase?: OnePhaseReadings;
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: 'admin' | 'operator';
  password: string;
  createdAt: string;
  active: boolean;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
  recordId?: string;
}

// ─── Meters Received Row ──────────────────────────────────────────────────────
export interface MetersReceivedRow {
  id: string;
  sNo: number;                // manual numeric input
  date: string;               // YYYY-MM-DD — display only, hidden on print
  subDivision: string;
  memoNo: string;             // digit part of memo
  memoDate: string;           // date part of memo — hidden on print
  lsName: string;             // LS Name — hidden on print
  staticSP: number;           // Static Single Phase
  static3P: number;           // Static 3 Phase
  pcSP: number;               // PC Single Phase
  pc3P: number;               // PC 3 Phase
  // totalSP & total3P are computed: static+pc
  createdBy: string;
  createdAt: string;
  synced: boolean;            // offline-sync flag
}

// ─── Storage Keys ─────────────────────────────────────────────────────────────
const RECORDS_KEY = 'meter_erp_records';
const USERS_KEY = 'meter_erp_users';
const LOGS_KEY = 'meter_erp_logs';
const SESSION_KEY = 'meter_erp_session';
const RECV_KEY = 'meter_erp_meters_received';
const RECV_QUEUE_KEY = 'meter_erp_recv_queue';   // offline pending saves

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getAll<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}
function saveAll<T>(key: string, data: T[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(data));
}
function uuid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ─── Seed default data ────────────────────────────────────────────────────────
export function seedDefaultData() {
  if (typeof window === 'undefined') return;
  const users = getAll<User>(USERS_KEY);
  if (users.length === 0) {
    const defaults: User[] = [
      { id: '1', username: 'admin', name: 'Admin User', role: 'admin', password: 'admin123', createdAt: new Date().toISOString(), active: true },
      { id: '2', username: 'operator1', name: 'Operator One', role: 'operator', password: 'op1pass', createdAt: new Date().toISOString(), active: true },
      { id: '3', username: 'operator2', name: 'Operator Two', role: 'operator', password: 'op2pass', createdAt: new Date().toISOString(), active: true },
    ];
    saveAll(USERS_KEY, defaults);
  }

  const records = getAll<MeterRecord>(RECORDS_KEY);
  if (records.length === 0) {
    const sampleRecords: MeterRecord[] = [];
    const faults: FaultType[] = ['Burnt', 'Slow', 'EPROM Damage', 'Missing', 'Theft', 'Mismatch', 'EOL', 'Damaged', 'Other'];
    const subs = SUB_DIVISIONS;
    let counter = 1;
    for (let i = 0; i < 50; i++) {
      const isThree = i % 3 !== 0;
      const fault = faults[i % faults.length];
      const date = new Date(2026, 2, Math.floor(Math.random() * 8) + 1);
      const r: MeterRecord = {
        id: uuid(),
        sNo: String(counter++).padStart(4, '0'),
        meterType: isThree ? '3phase' : '1phase',
        subDivision: subs[i % subs.length],
        acNo: String(10000000000000 + i * 137),
        consumerName: `Consumer ${i + 1}`,
        tariff: TARIFF_TYPES[i % TARIFF_TYPES.length],
        meterNo: `MTR${String(i + 1000)}`,
        make: METER_MAKES[i % METER_MAKES.length],
        mcoNo: `MCO${String(i + 2000)}`,
        date: date.toISOString().split('T')[0],
        faultType: fault,
        meterStatus: ['OK', 'Faulty', 'Replaced'][i % 3],
        technicalRemarks: `Sample remark for record ${i + 1}`,
        createdBy: i % 3 === 0 ? 'Admin User' : i % 3 === 1 ? 'Operator One' : 'Operator Two',
        createdAt: date.toISOString(),
        readings3Phase: isThree ? {
          mcoPeakKwh: 1000 + i * 10,
          mcoOffPeakKwh: 500 + i * 5,
          meterPeakKwh: 900 + i * 10,
          meterOffPeakKwh: 450 + i * 5,
          recoveredPeak: 100 + i,
          recoveredOffPeak: 50 + i,
          recoveredTotal: 150 + i * 2,
        } : undefined,
        readings1Phase: !isThree ? {
          readingOnMCO: 2000 + i * 20,
          readingOnMeter: 1800 + i * 20,
          difference: 200 + i,
        } : undefined,
      };
      sampleRecords.push(r);
    }
    saveAll(RECORDS_KEY, sampleRecords);
  }
}

// ─── Records CRUD ─────────────────────────────────────────────────────────────
export const recordsDB = {
  getAll: () => getAll<MeterRecord>(RECORDS_KEY),
  getById: (id: string) => getAll<MeterRecord>(RECORDS_KEY).find(r => r.id === id),
  create: (data: Omit<MeterRecord, 'id' | 'createdAt'>) => {
    const records = getAll<MeterRecord>(RECORDS_KEY);
    const record: MeterRecord = { ...data, id: uuid(), createdAt: new Date().toISOString() };
    records.unshift(record);
    saveAll(RECORDS_KEY, records);
    logActivity(data.createdBy, 'CREATE', `Created meter record ${data.sNo}`, record.id);
    return record;
  },
  update: (id: string, data: Partial<MeterRecord>, updatedBy: string) => {
    const records = getAll<MeterRecord>(RECORDS_KEY);
    const idx = records.findIndex(r => r.id === id);
    if (idx === -1) throw new Error('Record not found');
    records[idx] = { ...records[idx], ...data, updatedBy, updatedAt: new Date().toISOString() };
    saveAll(RECORDS_KEY, records);
    logActivity(updatedBy, 'UPDATE', `Updated meter record ${records[idx].sNo}`, id);
    return records[idx];
  },
  delete: (id: string, deletedBy: string) => {
    const records = getAll<MeterRecord>(RECORDS_KEY);
    const record = records.find(r => r.id === id);
    const filtered = records.filter(r => r.id !== id);
    saveAll(RECORDS_KEY, filtered);
    if (record) logActivity(deletedBy, 'DELETE', `Deleted meter record ${record.sNo}`, id);
  },
  filter: (opts: { subDivision?: string; faultType?: string; dateFrom?: string; dateTo?: string; meterType?: string }) => {
    let records = getAll<MeterRecord>(RECORDS_KEY);
    if (opts.subDivision) records = records.filter(r => r.subDivision === opts.subDivision);
    if (opts.faultType) records = records.filter(r => r.faultType === opts.faultType);
    if (opts.meterType) records = records.filter(r => r.meterType === opts.meterType);
    if (opts.dateFrom) records = records.filter(r => r.date >= opts.dateFrom!);
    if (opts.dateTo) records = records.filter(r => r.date <= opts.dateTo!);
    return records;
  },
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const usersDB = {
  getAll: () => getAll<User>(USERS_KEY),
  getById: (id: string) => getAll<User>(USERS_KEY).find(u => u.id === id),
  authenticate: (username: string, password: string) =>
    getAll<User>(USERS_KEY).find(u => u.username === username && u.password === password && u.active),
  create: (data: Omit<User, 'id' | 'createdAt'>) => {
    const users = getAll<User>(USERS_KEY);
    const user: User = { ...data, id: uuid(), createdAt: new Date().toISOString() };
    users.push(user);
    saveAll(USERS_KEY, users);
    return user;
  },
  update: (id: string, data: Partial<User>) => {
    const users = getAll<User>(USERS_KEY);
    const idx = users.findIndex(u => u.id === id);
    if (idx !== -1) { users[idx] = { ...users[idx], ...data }; saveAll(USERS_KEY, users); }
    return users[idx];
  },
  delete: (id: string) => {
    const users = getAll<User>(USERS_KEY).filter(u => u.id !== id);
    saveAll(USERS_KEY, users);
  },
};

// ─── Session ──────────────────────────────────────────────────────────────────
export const sessionDB = {
  get: (): User | null => {
    if (typeof window === 'undefined') return null;
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
  },
  set: (user: User) => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  },
  clear: () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(SESSION_KEY);
  },
};

// ─── Activity Log ─────────────────────────────────────────────────────────────
function logActivity(userName: string, action: string, details: string, recordId?: string) {
  const logs = getAll<ActivityLog>(LOGS_KEY);
  const log: ActivityLog = {
    id: uuid(), userId: '', userName, action, details,
    timestamp: new Date().toISOString(), recordId,
  };
  logs.unshift(log);
  if (logs.length > 500) logs.splice(500);
  saveAll(LOGS_KEY, logs);
}
export const activityDB = {
  getAll: () => getAll<ActivityLog>(LOGS_KEY),
  log: logActivity,
};

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export function getDashboardStats(records: MeterRecord[]) {
  const received = records.length;
  const checked = records.filter(r => r.meterStatus !== 'OK').length + Math.floor(records.length * 0.85);
  const balance = received - Math.min(checked, received);
  const slow = records.filter(r => r.faultType === 'Slow').length;
  const theft = records.filter(r => r.faultType === 'Theft').length;
  const eprom = records.filter(r => r.faultType === 'EPROM Damage').length;
  const eol = records.filter(r => r.faultType === 'EOL').length;
  const burnt = records.filter(r => r.faultType === 'Burnt').length;
  const damaged = records.filter(r => r.faultType === 'Damaged').length;
  const mismatch = records.filter(r => r.faultType === 'Mismatch').length;
  const missing = records.filter(r => r.faultType === 'Missing').length;
  const units3 = records.filter(r => r.meterType === '3phase').reduce((s, r) => s + (r.readings3Phase?.recoveredTotal || 0), 0);
  const units1 = records.filter(r => r.meterType === '1phase').reduce((s, r) => s + (r.readings1Phase?.difference || 0), 0);
  const totalUnits = units3 + units1;
  return { received, checked, balance, slow, theft, eprom, eol, burnt, damaged, mismatch, missing, totalUnits };
}

// ─── Meters Received DB ────────────────────────────────────────────────────────
export const metersReceivedDB = {
  getAll: (): MetersReceivedRow[] => getAll<MetersReceivedRow>(RECV_KEY),

  create: (data: Omit<MetersReceivedRow, 'id' | 'createdAt' | 'synced'>): MetersReceivedRow => {
    const rows = getAll<MetersReceivedRow>(RECV_KEY);
    const row: MetersReceivedRow = {
      ...data,
      id: Math.random().toString(36).slice(2) + Date.now().toString(36),
      createdAt: new Date().toISOString(),
      synced: navigator?.onLine ?? true,
    };
    rows.push(row);
    saveAll(RECV_KEY, rows);
    // if offline, queue it
    if (!row.synced) {
      const q = getAll<MetersReceivedRow>(RECV_QUEUE_KEY);
      q.push(row);
      saveAll(RECV_QUEUE_KEY, q);
    }
    return row;
  },

  update: (id: string, data: Partial<MetersReceivedRow>): MetersReceivedRow | null => {
    const rows = getAll<MetersReceivedRow>(RECV_KEY);
    const idx = rows.findIndex(r => r.id === id);
    if (idx === -1) return null;
    rows[idx] = { ...rows[idx], ...data };
    saveAll(RECV_KEY, rows);
    return rows[idx];
  },

  delete: (id: string): void => {
    const rows = getAll<MetersReceivedRow>(RECV_KEY).filter(r => r.id !== id);
    saveAll(RECV_KEY, rows);
  },

  // call when back online — marks queued rows as synced
  flushQueue: (): number => {
    const q = getAll<MetersReceivedRow>(RECV_QUEUE_KEY);
    if (q.length === 0) return 0;
    const rows = getAll<MetersReceivedRow>(RECV_KEY);
    let count = 0;
    q.forEach(qr => {
      const idx = rows.findIndex(r => r.id === qr.id);
      if (idx !== -1) { rows[idx].synced = true; count++; }
    });
    saveAll(RECV_KEY, rows);
    saveAll(RECV_QUEUE_KEY, []);
    return count;
  },

  getPendingCount: (): number => getAll<MetersReceivedRow>(RECV_QUEUE_KEY).length,
};
