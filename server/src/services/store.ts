import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import type { User, VocabWord, ArticleGroup } from '../types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DATABASE_URL = process.env.DATABASE_URL;

// ===== 数据库连接（懒加载） =====

let pool: pg.Pool | null = null;
function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: DATABASE_URL,
      ssl: DATABASE_URL?.includes('localhost')
        ? undefined
        : { rejectUnauthorized: false },
    });
  }
  return pool;
}

// 启动时建表
export async function initDatabase(): Promise<void> {
  if (!DATABASE_URL) return;
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at BIGINT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vocab (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      word TEXT NOT NULL,
      added_at BIGINT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      group_data JSONB NOT NULL,
      created_at BIGINT NOT NULL
    );
  `);
}

// ===== JSON 文件读写（本地开发模式） =====

function readJson<T>(file: string, fallback: T): T {
  const p = path.join(DATA_DIR, file);
  if (!fs.existsSync(p)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(file: string, data: unknown): void {
  const p = path.join(DATA_DIR, file);
  fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf-8');
}

function rowToUser(row: {
  id: string;
  email: string;
  password_hash: string;
  created_at: string | number;
}): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    createdAt: Number(row.created_at),
  };
}

// ===== 用户 =====

export async function findUserByEmail(email: string): Promise<User | undefined> {
  if (DATABASE_URL) {
    const r = await getPool().query('SELECT * FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    return r.rows.length > 0 ? rowToUser(r.rows[0]) : undefined;
  }
  const users = readJson<User[]>('users.json', []);
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export async function createUser(user: User): Promise<void> {
  if (DATABASE_URL) {
    await getPool().query(
      'INSERT INTO users (id, email, password_hash, created_at) VALUES ($1, $2, $3, $4)',
      [user.id, user.email, user.passwordHash, user.createdAt]
    );
    return;
  }
  const users = readJson<User[]>('users.json', []);
  users.push(user);
  writeJson('users.json', users);
}

export async function findUserById(id: string): Promise<User | undefined> {
  if (DATABASE_URL) {
    const r = await getPool().query('SELECT * FROM users WHERE id = $1', [id]);
    return r.rows.length > 0 ? rowToUser(r.rows[0]) : undefined;
  }
  const users = readJson<User[]>('users.json', []);
  return users.find((u) => u.id === id);
}

// ===== 生词本 =====

export async function getVocab(userId: string): Promise<VocabWord[]> {
  if (DATABASE_URL) {
    const r = await getPool().query(
      'SELECT word, added_at FROM vocab WHERE user_id = $1 ORDER BY added_at',
      [userId]
    );
    return r.rows.map(
      (row: { word: string; added_at: string | number }) => ({
        word: row.word,
        addedAt: Number(row.added_at),
      })
    );
  }
  const map = readJson<Record<string, VocabWord[]>>('vocab.json', {});
  return map[userId] ?? [];
}

export async function addVocab(
  userId: string,
  words: string[]
): Promise<VocabWord[]> {
  const existing = await getVocab(userId);
  const existingSet = new Set(existing.map((v) => v.word.toLowerCase()));
  const now = Date.now();
  const toAdd: string[] = [];
  for (const w of words) {
    const key = w.trim().toLowerCase();
    if (key && !existingSet.has(key)) {
      toAdd.push(w.trim());
      existingSet.add(key);
    }
  }

  if (DATABASE_URL) {
    for (const w of toAdd) {
      await getPool().query(
        'INSERT INTO vocab (user_id, word, added_at) VALUES ($1, $2, $3)',
        [userId, w, now]
      );
    }
  } else {
    const map = readJson<Record<string, VocabWord[]>>('vocab.json', {});
    map[userId] = [
      ...existing,
      ...toAdd.map((w) => ({ word: w, addedAt: now })),
    ];
    writeJson('vocab.json', map);
  }
  return getVocab(userId);
}

export async function removeVocab(
  userId: string,
  word: string
): Promise<VocabWord[]> {
  if (DATABASE_URL) {
    await getPool().query(
      'DELETE FROM vocab WHERE user_id = $1 AND LOWER(word) = LOWER($2)',
      [userId, word]
    );
  } else {
    const map = readJson<Record<string, VocabWord[]>>('vocab.json', {});
    map[userId] = (map[userId] ?? []).filter(
      (v) => v.word.toLowerCase() !== word.toLowerCase()
    );
    writeJson('vocab.json', map);
  }
  return getVocab(userId);
}

// ===== 历史记录 =====

export async function getHistory(userId: string): Promise<ArticleGroup[]> {
  if (DATABASE_URL) {
    const r = await getPool().query(
      'SELECT group_data FROM history WHERE user_id = $1 ORDER BY created_at DESC LIMIT 3',
      [userId]
    );
    return r.rows
      .map((row: { group_data: ArticleGroup }) => row.group_data)
      .reverse();
  }
  const map = readJson<Record<string, ArticleGroup[]>>('history.json', {});
  return map[userId] ?? [];
}

// 超过 3 组只保留最新 3 组
export async function addHistory(
  userId: string,
  group: ArticleGroup
): Promise<ArticleGroup[]> {
  if (DATABASE_URL) {
    await getPool().query(
      'INSERT INTO history (id, user_id, group_data, created_at) VALUES ($1, $2, $3, $4)',
      [group.id, userId, JSON.stringify(group), group.createdAt]
    );
    await getPool().query(
      'DELETE FROM history WHERE user_id = $1 AND id NOT IN (SELECT id FROM history WHERE user_id = $1 ORDER BY created_at DESC LIMIT 3)',
      [userId]
    );
    return getHistory(userId);
  }
  const map = readJson<Record<string, ArticleGroup[]>>('history.json', {});
  const list = map[userId] ?? [];
  list.push(group);
  const kept = list.slice(-3);
  map[userId] = kept;
  writeJson('history.json', map);
  return kept;
}
