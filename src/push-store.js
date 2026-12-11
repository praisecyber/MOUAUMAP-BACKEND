import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, '..', 'data');
const dataFile = path.join(dataDir, 'push-tokens.json');
let writeQueue = Promise.resolve();

async function readTokens() {
  if (!existsSync(dataDir)) await mkdir(dataDir, { recursive: true });
  if (!existsSync(dataFile)) return {};
  const raw = await readFile(dataFile, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Push token store must contain a JSON object.');
  }
  return parsed;
}

function updateTokens(update) {
  const task = writeQueue.then(async () => {
    const tokens = await readTokens();
    if (update(tokens)) await writeFile(dataFile, JSON.stringify(tokens, null, 2), 'utf8');
  });
  writeQueue = task.catch(() => {});
  return task;
}

export function registerPushToken(uid, token, platform) {
  return updateTokens(tokens => {
    const userTokens = Array.isArray(tokens[uid]) ? tokens[uid] : [];
    tokens[uid] = [
      ...userTokens.filter(entry => entry.token !== token),
      { token, platform, updatedAt: new Date().toISOString() }
    ];
    return true;
  });
}

export function removePushToken(uid, token) {
  return updateTokens(tokens => {
    if (!Array.isArray(tokens[uid])) return false;
    tokens[uid] = tokens[uid].filter(entry => entry.token !== token);
    if (!tokens[uid].length) delete tokens[uid];
    return true;
  });
}
