import { Database } from "bun:sqlite";
import { mkdirSync } from "fs";
import { dirname } from "path";
import type { StoredRelease } from "../types";
import { config } from "../config";

const MIGRATIONS: [string, string][] = [
  ["release_id", "INTEGER"],
  ["release_name", "TEXT"],
  ["body", "TEXT"],
  ["target_commitish", "TEXT"],
  ["created_at", "TEXT"],
  ["updated_at", "TEXT"],
  ["author_login", "TEXT"],
  ["author_avatar_url", "TEXT"],
  ["author_url", "TEXT"],
];

type DbRow = {
  repo: string;
  tag_name: string;
  published_at: string;
  release_id: number | null;
  release_name: string | null;
  body: string | null;
  target_commitish: string | null;
  created_at: string | null;
  updated_at: string | null;
  author_login: string | null;
  author_avatar_url: string | null;
  author_url: string | null;
};

const SELECT_COLS =
  "repo, tag_name, published_at, release_id, release_name, body, target_commitish, created_at, updated_at, author_login, author_avatar_url, author_url";

function rowToStoredRelease(row: DbRow): StoredRelease {
  return {
    repo: row.repo,
    tag_name: row.tag_name,
    published_at: row.published_at,
    release_id: row.release_id ?? 0,
    release_name: row.release_name,
    body: row.body,
    target_commitish: row.target_commitish ?? "",
    created_at: row.created_at ?? "",
    updated_at: row.updated_at ?? "",
    author_login: row.author_login,
    author_avatar_url: row.author_avatar_url,
    author_url: row.author_url,
  };
}

let db: Database | null = null;
let migrated = false;

function runMigrations(dbInstance: Database): void {
  if (migrated) return;
  for (const [col, type] of MIGRATIONS) {
    try {
      dbInstance.run(`ALTER TABLE releases ADD COLUMN ${col} ${type}`);
    } catch {
      // column already exists
    }
  }
  migrated = true;
}

function getDb(): Database {
  if (!db) {
    const dir = dirname(config.database.path);
    if (dir !== ".") mkdirSync(dir, { recursive: true });
    db = new Database(config.database.path, { create: true });
    db.run(`
      CREATE TABLE IF NOT EXISTS releases (
        repo TEXT PRIMARY KEY,
        tag_name TEXT NOT NULL,
        published_at TEXT NOT NULL,
        release_id INTEGER,
        release_name TEXT,
        body TEXT,
        target_commitish TEXT,
        created_at TEXT,
        updated_at TEXT,
        author_login TEXT,
        author_avatar_url TEXT,
        author_url TEXT
      )
    `);
    runMigrations(db);
  }
  return db;
}

export function getAllStoredReleases(): StoredRelease[] {
  const rows = getDb()
    .query<DbRow, void>(`SELECT ${SELECT_COLS} FROM releases`)
    .all();
  return rows.map(rowToStoredRelease);
}

export function getStoredRelease(repo: string): StoredRelease | null {
  const row = getDb()
    .query<DbRow, string>(`SELECT ${SELECT_COLS} FROM releases WHERE repo = ?`)
    .get(repo);
  return row ? rowToStoredRelease(row) : null;
}

export function upsertRelease(release: StoredRelease): void {
  getDb()
    .query(
      `INSERT OR REPLACE INTO releases (
        repo, tag_name, published_at, release_id, release_name, body,
        target_commitish, created_at, updated_at,
        author_login, author_avatar_url, author_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      release.repo,
      release.tag_name,
      release.published_at,
      release.release_id,
      release.release_name,
      release.body,
      release.target_commitish,
      release.created_at,
      release.updated_at,
      release.author_login,
      release.author_avatar_url,
      release.author_url
    );
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    migrated = false;
  }
}
