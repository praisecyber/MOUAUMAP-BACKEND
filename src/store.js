import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, '..', 'data');
const dataFile = path.join(dataDir, 'places.json');

// Simple JSON-file store. Good enough for a small student-run project.
// NOTE: on most free hosts (e.g. Render free tier) the filesystem is
// wiped on every redeploy/restart, so this is not durable long-term —
// see the README for how to attach a persistent disk, or swap this
// module for a real database later without changing the API routes.

async function ensureFile() {
  if (!existsSync(dataDir)) await mkdir(dataDir, { recursive: true });
  if (!existsSync(dataFile)) await writeFile(dataFile, '[]', 'utf8');
}

export async function readPlaces() {
  await ensureFile();
  const raw = await readFile(dataFile, 'utf8');
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function writePlaces(places) {
  await ensureFile();
  await writeFile(dataFile, JSON.stringify(places, null, 2), 'utf8');
}
