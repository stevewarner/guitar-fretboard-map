import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

// Neon's HTTP driver: one stateless request per query, nothing left open, so
// the database can suspend between visits (@vercel/postgres's `.query()` kept
// a pooled connection alive). See docs/NEON_MIGRATION.md.
//
// Created on first use, not at import: some lesson pages query during
// `next build`, where a missing env var would otherwise throw at import.
let sql: NeonQueryFunction<false, false> | null = null;

export async function query<T>(text: string, params: unknown[] = []) {
  sql ??= neon(process.env.POSTGRES_URL_NON_POOLING!);
  return (await sql.query(text, params)) as T[];
}
