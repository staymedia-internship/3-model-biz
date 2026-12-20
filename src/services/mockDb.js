import { SEEDS } from "./seeds";

/*
  MOCK-MODE ONLY: a tiny "database" kept in this browser's localStorage so you can test the admin dashboard and the
  customer portal before the PHP backend exists. Each collection is a list of records, created from SEEDS the first time.
  Real mode never imports this (the production build with VITE_USE_MOCK=false drops it).
*/

const PREFIX = "sarab_db_";
const memory = {};

export function readCollection(name) {
  if (memory[name]) return memory[name];
  try {
    const raw = localStorage.getItem(PREFIX + name);
    if (raw) {
      memory[name] = JSON.parse(raw);
      return memory[name];
    }
  } catch {
    // storage blocked: use in-memory data only
  }
  const seeded = SEEDS[name]();
  writeCollection(name, seeded);
  return seeded;
}

export function writeCollection(name, list) {
  memory[name] = list;
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(list));
  } catch {
    // quota or blocked storage: the change still lives in memory until the page is closed
  }
}

export function nextId(list) {
  return list.reduce((max, item) => (typeof item.id === "number" ? Math.max(max, item.id) : max), 0) + 1;
}

export function resetDatabase() {
  Object.keys(SEEDS).forEach((name) => {
    delete memory[name];
    try {
      localStorage.removeItem(PREFIX + name);
    } catch {
      // ignore
    }
  });
}
