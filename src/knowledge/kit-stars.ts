import type Database from "better-sqlite3";
import { getDb } from "./store.js";

export type KitCategory = "skills" | "plugins" | "hooks" | "prompts";

export interface KitSnapshot {
  category: KitCategory;
  repo: string;
  day: string;
  stars: number;
  description: string;
  createdAt: string;
}

let migrated: Database.Database | null = null;

/**
 * Own table, apart from repo_stars: the daily brief ranks everything in that
 * one, and hundreds of topic-search repos would crowd out GitHub Trending.
 */
function conn(): Database.Database {
  const db = getDb();
  if (migrated !== db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS kit_stars (
        category TEXT NOT NULL,
        repo TEXT NOT NULL,
        day TEXT NOT NULL,
        stars INTEGER NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        PRIMARY KEY (category, repo, day)
      );
      CREATE INDEX IF NOT EXISTS idx_kit_stars_day ON kit_stars(day);
    `);
    migrated = db;
  }
  return db;
}

export const kitStars = {
  /** Idempotent per day: the last reading wins. */
  record(snapshot: KitSnapshot) {
    conn()
      .prepare(
        `INSERT INTO kit_stars (category, repo, day, stars, description, created_at)
         VALUES (@category, @repo, @day, @stars, @description, @createdAt)
         ON CONFLICT(category, repo, day) DO UPDATE SET
           stars = excluded.stars,
           description = excluded.description`,
      )
      .run(snapshot);
  },

  hasDay(category: KitCategory, day: string): boolean {
    return (
      conn()
        .prepare(
          "SELECT 1 FROM kit_stars WHERE category = ? AND day = ? LIMIT 1",
        )
        .get(category, day) !== undefined
    );
  },

  since(day: string, limit = 10_000): KitSnapshot[] {
    return conn()
      .prepare(
        `SELECT category, repo, day, stars, description, created_at AS createdAt
         FROM kit_stars WHERE day >= ? ORDER BY day DESC LIMIT ?`,
      )
      .all(day, limit) as KitSnapshot[];
  },
};
