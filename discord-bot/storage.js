import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const DATA_FILE = process.env.DATA_FILE || "./data/results.json";

async function readAll() {
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeAll(rows) {
  await mkdir(dirname(DATA_FILE), { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(rows, null, 2), "utf8");
}

export async function addResult(entry) {
  const rows = await readAll();
  rows.push({ ...entry, createdAt: new Date().toISOString() });
  await writeAll(rows);
}

export async function getResults({ gamemode } = {}) {
  const rows = await readAll();
  return gamemode ? rows.filter((r) => r.gamemode === gamemode) : rows;
}
