import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { ENTITIES, Entity, SETTINGS, defaultSettings } from './entities';
import { SEED } from './seed';

export type Role = 'admin' | 'learner';
export type User = { id: string; email: string; name: string; role: Role };
export type CertStatus = 'valid' | 'revoked' | 'expired';
export type Certificate = {
  id: string; holder: string; course: string; track: string; level: string;
  grade: string; issued_at: string; expires_at: string | null; status: CertStatus; created_at: string;
};
export type CertInput = {
  id?: string; holder: string; course: string; track: string; level: string;
  grade: string; issuedAt: string; expiresAt?: string; status: CertStatus;
};
export type Row = Record<string, any> & { id: string };
export type Challenge = { slug: string; title: string; category: string; difficulty: string; points: number; description: string; hint: string; file_url: string };
export type LeaderRow = { name: string; points: number; solves: number };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^CNX-\d{4}-\d{4}$/;
const now = () => new Date().toISOString();

const sha256 = (s: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s);
const hashPw = (pw: string, salt: string) => sha256(`${salt}:${pw}`);
const requireAdmin = (u: User) => { if (u.role !== 'admin') throw new Error('Admin access required'); };



let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export const getDb = (): Promise<SQLite.SQLiteDatabase> => {
  if (!dbPromise) {
    dbPromise = init().catch((error) => {
      console.error('[DB] Initialization failed:', error);

      // Allow retry after initialization failure
      dbPromise = null;

      throw error;
    });
  }

  return dbPromise;
};



const createSql = (e: Entity) =>
  `CREATE TABLE IF NOT EXISTS ${e.key} (id TEXT PRIMARY KEY NOT NULL, ${e.fields
    .map((f) => `${f.key} ${f.type === 'number' || f.type === 'bool' ? 'INTEGER' : 'TEXT'}${f.unique ? ' UNIQUE' : ''}`)
    .join(', ')}, position INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`;





async function init() {
  console.log('[DB] 1. Starting initialization');

  console.log('[DB] 2. Opening SQLite database...');
  const db = await SQLite.openDatabaseAsync('cybernetix_v2.db');
  console.log('[DB] 3. SQLite database opened');

  console.log('[DB] 4. Creating core tables...');
  await db.execAsync(`
    ${Platform.OS === 'web' ? '' : 'PRAGMA journal_mode = WAL;'}
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'learner', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS certificates (id TEXT PRIMARY KEY NOT NULL, holder TEXT NOT NULL, course TEXT NOT NULL, track TEXT NOT NULL DEFAULT '', level TEXT NOT NULL DEFAULT '', grade TEXT NOT NULL DEFAULT '', issued_at TEXT NOT NULL, expires_at TEXT, status TEXT NOT NULL DEFAULT 'valid', created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS submissions (id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, slug TEXT NOT NULL, is_correct INTEGER NOT NULL, points INTEGER NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS enrollments (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, course_id TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (user_id, course_id));
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT);
  `);
  console.log('[DB] 5. Core tables created');

  for (const e of ENTITIES) {
    console.log(`[DB] Creating entity table: ${e.key}`);
    await db.execAsync(createSql(e));
  }
  console.log('[DB] 6. Entity tables created');

  console.log('[DB] 7. Starting seed...');
  await seed(db);
  console.log('[DB] 8. Seed completed');

  console.log('[DB] 9. Initialization completed successfully');
  return db;
}





async function seed(db: SQLite.SQLiteDatabase) {
  if (!(await db.getFirstAsync('SELECT id FROM users LIMIT 1'))) {
    const salt = Crypto.randomUUID();
    await db.runAsync('INSERT INTO users (id,email,name,password_hash,salt,role,created_at) VALUES (?,?,?,?,?,?,?)',
      [Crypto.randomUUID(), 'admin@cybernetix.local', 'Admin', await hashPw('admin123', salt), salt, 'admin', now()]);
  }
  const seeded = async (name: string) => !!(await db.getFirstAsync('SELECT key FROM kv WHERE key = ?', [`seeded_${name}`]));
  const mark = (name: string) => db.runAsync('INSERT OR REPLACE INTO kv (key,value) VALUES (?,?)', [`seeded_${name}`, '1']);

  if (!(await seeded('certificates'))) {
    const demo = [
      ['CNX-2026-0001', 'Arif Hossain', 'Web Application Security 101', 'Web', 'Beginner', 'A', '2026-02-14', null, 'valid'],
      ['CNX-2026-0042', 'Nadia Rahman', 'Active Directory Attacks', 'Red Team', 'Advanced', 'A+', '2026-04-02', '2029-04-02', 'valid'],
      ['CNX-2025-0777', 'Sajid Karim', 'SOC Analyst Fundamentals', 'Blue Team', 'Beginner', 'B', '2025-09-10', null, 'revoked'],
    ];
    for (const d of demo) {
      await db.runAsync('INSERT OR IGNORE INTO certificates (id,holder,course,track,level,grade,issued_at,expires_at,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)', [...d, now()]);
    }
    await mark('certificates');
  }
  for (const e of ENTITIES) {
    const rows = SEED[e.key];
    if (!rows?.length || (await seeded(e.key))) continue;
    for (const r of rows) await insertInternal(db, e, r);
    await mark(e.key);
  }
}

/* ---------- generic content CRUD ---------- */
async function prepare(e: Entity, v: Record<string, any>, forUpdate: boolean) {
  const cols: string[] = [];
  const vals: any[] = [];
  for (const f of e.fields) {
    const raw = v[f.key] ?? f.def;
    const t = f.type ?? 'text';
    let val: any;
    if (t === 'number') val = Number(raw) || 0;
    else if (t === 'bool') val = raw === true || raw === 1 || raw === '1' || raw === 'true' ? 1 : 0;
    else val = String(raw ?? '').trim();
    const label = f.label.replace(' *', '');
    if (t === 'secret') {
      if (!val) { if (forUpdate) continue; if (f.required) throw new Error(`${label} is required`); }
      else val = await sha256(val);
    } else if (f.required && t !== 'bool' && t !== 'number' && val === '') {
      throw new Error(`${label} is required`);
    }
    if (t === 'url' && val && !/^https?:\/\//i.test(val)) throw new Error(`${label} must start with http:// or https://`);
    if (t === 'date' && val && !DATE_RE.test(val)) throw new Error(`${label} must look like 2026-04-02`);
    cols.push(f.key);
    vals.push(val);
  }
  return { cols, vals };
}

async function insertInternal(db: SQLite.SQLiteDatabase, e: Entity, v: Record<string, any>) {
  const { cols, vals } = await prepare(e, v, false);
  const pos = (await db.getFirstAsync<{ m: number }>(`SELECT COALESCE(MAX(position),0)+1 AS m FROM ${e.key}`))!.m;
  const id = Crypto.randomUUID();
  try {
    await db.runAsync(
      `INSERT INTO ${e.key} (id,${cols.join(',')},position,created_at) VALUES (${['?', ...cols.map(() => '?'), '?', '?'].join(',')})`,
      [id, ...vals, pos, now()],
    );
  } catch (err) {
    if (/UNIQUE/i.test(String(err))) throw new Error('A record with the same unique value (slug/handle) already exists');
    throw err;
  }
  return id;
}

export async function listRows(e: Entity): Promise<Row[]> {
  const db = await getDb();
  return db.getAllAsync<Row>(`SELECT * FROM ${e.key} ORDER BY position ASC, created_at ASC`);
}
export async function insertRow(actor: User, e: Entity, v: Record<string, any>) {
  requireAdmin(actor);
  return insertInternal(await getDb(), e, v);
}
export async function updateRow(actor: User, e: Entity, id: string, v: Record<string, any>) {
  requireAdmin(actor);
  const db = await getDb();
  const { cols, vals } = await prepare(e, v, true);
  try {
    await db.runAsync(`UPDATE ${e.key} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, [...vals, id]);
  } catch (err) {
    if (/UNIQUE/i.test(String(err))) throw new Error('A record with the same unique value (slug/handle) already exists');
    throw err;
  }
}
export async function deleteRow(actor: User, e: Entity, id: string) {
  requireAdmin(actor);
  const db = await getDb();
  await db.runAsync(`DELETE FROM ${e.key} WHERE id = ?`, [id]);
}
export async function importRows(actor: User, e: Entity, json: string) {
  requireAdmin(actor);
  let arr: any;
  try { arr = JSON.parse(json); } catch { throw new Error('That is not valid JSON'); }
  if (!Array.isArray(arr)) throw new Error('Paste a JSON array, for example [{"title":"..."}]');
  const db = await getDb();
  let n = 0;
  await db.withTransactionAsync(async () => {
    for (const [i, item] of arr.entries()) {
      try { await insertInternal(db, e, item); n++; } catch (err) { throw new Error(`Item ${i + 1}: ${(err as Error).message}`); }
    }
  });
  return n;
}

/* ---------- settings ---------- */
export async function getSettings() {
  const db = await getDb();
  const out = defaultSettings();
  for (const r of await db.getAllAsync<{ key: string; value: string }>('SELECT key,value FROM settings')) out[r.key] = r.value;
  return out;
}
export async function saveSettings(actor: User, vals: Record<string, string>) {
  requireAdmin(actor);
  const db = await getDb();
  for (const s of SETTINGS) {
    if (vals[s.key] !== undefined) await db.runAsync('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', [s.key, vals[s.key].trim()]);
  }
}

/* ---------- consultations (public contact form) ---------- */
export async function submitConsultation(i: { name: string; email: string; phone: string; message: string }) {
  const name = i.name.trim(), email = i.email.trim(), phone = i.phone.trim();
  if (name.length < 2) throw new Error('Enter your name');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address');
  if (!/^\+?[0-9\s-]{7,20}$/.test(phone)) throw new Error('Enter a valid mobile number');
  const e = ENTITIES.find((x) => x.key === 'consultations')!;
  await insertInternal(await getDb(), e, { name, email, phone, message: i.message.slice(0, 1000), status: 'new' });
}

/* ---------- session & auth ---------- */
export async function setSession(userId: string | null) {
  const db = await getDb();
  if (userId) await db.runAsync('INSERT OR REPLACE INTO kv (key,value) VALUES (?,?)', ['session', userId]);
  else await db.runAsync('DELETE FROM kv WHERE key = ?', ['session']);
}
export async function restoreSession(): Promise<User | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', ['session']);
  if (!row) return null;
  return db.getFirstAsync<User>('SELECT id,email,name,role FROM users WHERE id = ?', [row.value]);
}
export async function registerUser(name: string, email: string, password: string): Promise<User> {
  name = name.trim(); email = email.trim().toLowerCase();
  if (name.length < 2) throw new Error('Enter your name');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address');
  if (password.length < 8) throw new Error('Password must be at least 8 characters');
  const db = await getDb();
  const salt = Crypto.randomUUID();
  const id = Crypto.randomUUID();
  try {
    await db.runAsync('INSERT INTO users (id,email,name,password_hash,salt,role,created_at) VALUES (?,?,?,?,?,?,?)',
      [id, email, name, await hashPw(password, salt), salt, 'learner', now()]);
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) throw new Error('An account with this email already exists');
    throw e;
  }
  return { id, email, name, role: 'learner' };
}
export async function loginUser(email: string, password: string): Promise<User> {
  const db = await getDb();
  const row = await db.getFirstAsync<User & { password_hash: string; salt: string }>(
    'SELECT id,email,name,role,password_hash,salt FROM users WHERE email = ?', [email.trim().toLowerCase()]);
  if (!row || (await hashPw(password, row.salt)) !== row.password_hash) throw new Error('Wrong email or password');
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}
export async function changePassword(user: User, oldPw: string, newPw: string) {
  if (newPw.length < 8) throw new Error('New password must be at least 8 characters');
  const db = await getDb();
  const row = await db.getFirstAsync<{ password_hash: string; salt: string }>('SELECT password_hash,salt FROM users WHERE id = ?', [user.id]);
  if (!row || (await hashPw(oldPw, row.salt)) !== row.password_hash) throw new Error('Current password is wrong');
  const salt = Crypto.randomUUID();
  await db.runAsync('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?', [await hashPw(newPw, salt), salt, user.id]);
}

/* ---------- users (admin) ---------- */
export async function listUsers(actor: User) {
  requireAdmin(actor);
  const db = await getDb();
  return db.getAllAsync<User & { created_at: string; points: number }>(
    `SELECT u.id,u.email,u.name,u.role,u.created_at,
       COALESCE((SELECT SUM(points) FROM submissions s WHERE s.user_id=u.id AND s.is_correct=1),0) AS points
     FROM users u ORDER BY u.created_at DESC`);
}
export async function setUserRole(actor: User, id: string, role: Role) {
  requireAdmin(actor);
  if (id === actor.id) throw new Error('You cannot change your own role');
  await (await getDb()).runAsync('UPDATE users SET role = ? WHERE id = ?', [role, id]);
}
export async function deleteUser(actor: User, id: string) {
  requireAdmin(actor);
  if (id === actor.id) throw new Error('You cannot delete your own account');
  await (await getDb()).runAsync('DELETE FROM users WHERE id = ?', [id]);
}
export async function listSubmissions(actor: User) {
  requireAdmin(actor);
  return (await getDb()).getAllAsync<{ id: string; name: string; slug: string; title: string | null; is_correct: number; points: number; created_at: string }>(
    `SELECT s.id,u.name,s.slug,c.title,s.is_correct,s.points,s.created_at FROM submissions s
     JOIN users u ON u.id=s.user_id LEFT JOIN challenges c ON c.slug=s.slug ORDER BY s.created_at DESC LIMIT 300`);
}
export async function adminStats(actor: User) {
  requireAdmin(actor);
  const db = await getDb();
  const n = async (sql: string) => (await db.getFirstAsync<{ n: number }>(sql))!.n;
  return {
    users: await n('SELECT COUNT(*) AS n FROM users'),
    certificates: await n('SELECT COUNT(*) AS n FROM certificates'),
    challenges: await n('SELECT COUNT(*) AS n FROM challenges'),
    courses: await n('SELECT COUNT(*) AS n FROM courses'),
    submissions: await n('SELECT COUNT(*) AS n FROM submissions'),
    requests: await n("SELECT COUNT(*) AS n FROM consultations WHERE status = 'new'"),
  };
}

/* ---------- certificates ---------- */
export async function getCertificate(id: string) {
  return (await getDb()).getFirstAsync<Certificate>('SELECT * FROM certificates WHERE id = ?', [id.trim().toUpperCase()]);
}
export async function listCertificates() {
  return (await getDb()).getAllAsync<Certificate>('SELECT * FROM certificates ORDER BY created_at DESC');
}
async function nextCertId(db: SQLite.SQLiteDatabase, year: string) {
  const last = await db.getFirstAsync<{ id: string }>('SELECT id FROM certificates WHERE id LIKE ? ORDER BY id DESC LIMIT 1', [`CNX-${year}-%`]);
  const n = last ? parseInt(last.id.slice(-4), 10) + 1 : 1;
  return `CNX-${year}-${String(n).padStart(4, '0')}`;
}
export async function addCertificate(actor: User, i: CertInput): Promise<Certificate> {
  requireAdmin(actor);
  const holder = i.holder.trim(), course = i.course.trim();
  if (holder.length < 2) throw new Error('Holder name is required');
  if (!course) throw new Error('Course is required');
  if (!DATE_RE.test(i.issuedAt)) throw new Error('Issued date must look like 2026-04-02');
  if (i.expiresAt && !DATE_RE.test(i.expiresAt)) throw new Error('Expiry date must look like 2029-04-02');
  const db = await getDb();
  let id = i.id?.trim().toUpperCase();
  if (id) { if (!ID_RE.test(id)) throw new Error('Certificate ID must look like CNX-2026-0001'); }
  else id = await nextCertId(db, i.issuedAt.slice(0, 4));
  try {
    await db.runAsync('INSERT INTO certificates (id,holder,course,track,level,grade,issued_at,expires_at,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [id, holder, course, i.track.trim(), i.level.trim(), i.grade.trim(), i.issuedAt, i.expiresAt?.trim() || null, i.status, now()]);
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) throw new Error(`Certificate ${id} already exists`);
    throw e;
  }
  return (await getCertificate(id))!;
}
export async function setCertificateStatus(actor: User, id: string, status: CertStatus) {
  requireAdmin(actor);
  await (await getDb()).runAsync('UPDATE certificates SET status = ? WHERE id = ?', [status, id]);
}
export async function deleteCertificate(actor: User, id: string) {
  requireAdmin(actor);
  await (await getDb()).runAsync('DELETE FROM certificates WHERE id = ?', [id]);
}

/* ---------- labs, leaderboard, enrollments, dashboard ---------- */
export async function listChallenges() {
  return (await getDb()).getAllAsync<Challenge>(
    'SELECT slug,title,category,difficulty,points,description,hint,file_url FROM challenges WHERE is_active = 1 ORDER BY category, title');
}
export async function solvedSlugs(userId: string) {
  const rows = await (await getDb()).getAllAsync<{ slug: string }>('SELECT DISTINCT slug FROM submissions WHERE user_id = ? AND is_correct = 1', [userId]);
  return new Set(rows.map((r) => r.slug));
}
export async function submitFlag(user: User, slug: string, flag: string) {
  const db = await getDb();
  const ch = await db.getFirstAsync<{ points: number; flag: string }>('SELECT points,flag FROM challenges WHERE slug = ? AND is_active = 1', [slug]);
  if (!ch) throw new Error('Challenge not found');
  if ((await solvedSlugs(user.id)).has(slug)) return { correct: true, points: 0, already: true };
  const correct = (await sha256(flag.trim())) === ch.flag;
  const pts = correct ? ch.points : 0;
  await db.runAsync('INSERT INTO submissions (id,user_id,slug,is_correct,points,created_at) VALUES (?,?,?,?,?,?)', [Crypto.randomUUID(), user.id, slug, correct ? 1 : 0, pts, now()]);
  return { correct, points: pts, already: false };
}
export async function leaderboard() {
  return (await getDb()).getAllAsync<LeaderRow>(
    `SELECT u.name AS name, SUM(s.points) AS points, COUNT(DISTINCT s.slug) AS solves
     FROM submissions s JOIN users u ON u.id = s.user_id WHERE s.is_correct = 1
     GROUP BY s.user_id ORDER BY points DESC, solves DESC`);
}
export async function userStats(userId: string) {
  const db = await getDb();
  const agg = (await db.getFirstAsync<{ points: number | null; solves: number }>(
    'SELECT SUM(points) AS points, COUNT(DISTINCT slug) AS solves FROM submissions WHERE user_id = ? AND is_correct = 1', [userId]))!;
  const recent = await db.getAllAsync<{ id: string; title: string | null; slug: string; is_correct: number; points: number; created_at: string }>(
    `SELECT s.id,c.title,s.slug,s.is_correct,s.points,s.created_at FROM submissions s LEFT JOIN challenges c ON c.slug=s.slug
     WHERE s.user_id = ? ORDER BY s.created_at DESC LIMIT 20`, [userId]);
  return { points: agg.points ?? 0, solves: agg.solves, recent };
}
export async function enrolledIds(userId: string) {
  const rows = await (await getDb()).getAllAsync<{ course_id: string }>('SELECT course_id FROM enrollments WHERE user_id = ?', [userId]);
  return new Set(rows.map((r) => r.course_id));
}
export async function enroll(userId: string, courseId: string) {
  await (await getDb()).runAsync('INSERT OR IGNORE INTO enrollments (user_id,course_id,created_at) VALUES (?,?,?)', [userId, courseId, now()]);
}
export async function unenroll(userId: string, courseId: string) {
  await (await getDb()).runAsync('DELETE FROM enrollments WHERE user_id = ? AND course_id = ?', [userId, courseId]);
}
export async function myCourses(userId: string) {
  return (await getDb()).getAllAsync<Row>(
    'SELECT c.* FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.user_id = ? ORDER BY e.created_at DESC', [userId]);
}
