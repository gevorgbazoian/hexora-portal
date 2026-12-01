import fs from "fs";
import os from "os";
import path from "path";
import { generateManageToken } from "@/lib/organizer-auth";
import { createInitialSeedData, LocalDatabaseState } from "./seed";

declare global {
  // eslint-disable-next-line no-var
  var __hexoraMemoryStore: LocalDatabaseState | undefined;
  // eslint-disable-next-line no-var
  var __hexoraMemoryReceipts: Map<string, Buffer> | undefined;
}

function isServerlessReadOnlyEnv(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.VERCEL ||
      process.env.LAMBDA_TASK_ROOT
  );
}

function resolveDataDir(): string {
  if (isServerlessReadOnlyEnv()) {
    return path.join(os.tmpdir(), "hexora-portal-data");
  }
  return path.join(process.cwd(), ".hexora-data");
}

function getPaths(): { dataDir: string; storePath: string; uploadsDir: string } {
  const dataDir = resolveDataDir();
  return {
    dataDir,
    storePath: path.join(dataDir, "store.json"),
    uploadsDir: path.join(dataDir, "uploads"),
  };
}

function ensureDirs(): boolean {
  const { dataDir, uploadsDir } = getPaths();
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

function getMemoryStore(): LocalDatabaseState {
  if (!globalThis.__hexoraMemoryStore) {
    globalThis.__hexoraMemoryStore = createInitialSeedData();
  }
  return globalThis.__hexoraMemoryStore;
}

function safeWriteFile(filePath: string, content: string): void {
  try {
    fs.writeFileSync(filePath, content, "utf8");
  } catch {
    // Ֆայլային համակարգի սահմանափակման դեպքում օգտագործվում է հիշողության պահոցը
  }
}

export function readLocalStore(): LocalDatabaseState {
  if (!ensureDirs()) {
    return getMemoryStore();
  }

  const { storePath } = getPaths();

  if (!fs.existsSync(storePath)) {
    const initial = createInitialSeedData();
    globalThis.__hexoraMemoryStore = initial;
    safeWriteFile(storePath, JSON.stringify(initial, null, 2));
    return initial;
  }

  try {
    const raw = fs.readFileSync(storePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
    if (!Array.isArray(parsed.events)) {
      const initial = createInitialSeedData();
      globalThis.__hexoraMemoryStore = initial;
      safeWriteFile(storePath, JSON.stringify(initial, null, 2));
      return initial;
    }

    let dirty = false;
    const organizers = Array.isArray(parsed.organizers)
      ? parsed.organizers.map((org) => {
          const next = { ...org };
          if (!next.branch_track) {
            next.branch_track = "personal_celebrations";
            dirty = true;
          }
          if (next.default_payment_details === undefined) {
            next.default_payment_details = "";
            dirty = true;
          }
          if (next.telegram_target === undefined) {
            next.telegram_target = "";
            dirty = true;
          }
          return next;
        })
      : ((dirty = true), []);

    const seedDefaultsById = new Map(
      createInitialSeedData().events.map((s) => [s.id, s])
    );

    const events = parsed.events.map((ev) => {
      const next = { ...ev };
      const seedMatch = seedDefaultsById.get(next.id);
      if (!next.manage_token) {
        next.manage_token = generateManageToken();
        dirty = true;
      }
      if (!next.manage_pin) {
        next.manage_pin =
          seedMatch?.manage_pin ||
          String(Math.floor(1000 + Math.random() * 9000));
        dirty = true;
      }
      if (!next.event_category) {
        next.event_category =
          seedMatch?.event_category ||
          (next.mode === "invitation" ? "wedding" : "private_party");
        dirty = true;
      }
      if (next.dress_code === undefined) {
        next.dress_code = seedMatch?.dress_code || "";
        dirty = true;
      }
      if (next.age_restriction === undefined) {
        next.age_restriction = seedMatch?.age_restriction || "";
        dirty = true;
      }
      if (next.organizer_id === undefined) {
        next.organizer_id = null;
        dirty = true;
      }
      if (!next.table_capacity || next.table_capacity < 1) {
        next.table_capacity = 10;
        dirty = true;
      }
      if (next.tables_count === undefined) {
        next.tables_count =
          seedMatch?.tables_count ??
          Math.max(
            1,
            Math.ceil((next.total_capacity || 80) / (next.table_capacity || 10))
          );
        dirty = true;
      }
      if (!Array.isArray(next.table_names)) {
        next.table_names = [];
        dirty = true;
      }
      if (next.allow_multi_guest === undefined) {
        next.allow_multi_guest = true;
        dirty = true;
      }
      if (!next.theme_preset) {
        next.theme_preset = "classic_aristocratic";
        dirty = true;
      }
      if (next.organizer_telegram === undefined) {
        next.organizer_telegram = "";
        dirty = true;
      }
      return next;
    });

    const bookings_passes = Array.isArray(parsed.bookings_passes)
      ? parsed.bookings_passes.map((b) => {
          const next = { ...b };
          if (!next.group_code) {
            next.group_code = next.order_code;
            dirty = true;
          }
          if (!next.guest_index) {
            next.guest_index = 1;
            dirty = true;
          }
          if (!next.group_size) {
            next.group_size = 1;
            dirty = true;
          }
          if (next.seat_number === undefined) {
            next.seat_number = null;
            dirty = true;
          }
          return next;
        })
      : [];

    const normalized: LocalDatabaseState = {
      organizers,
      events,
      slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      bookings_passes,
    };

    globalThis.__hexoraMemoryStore = normalized;
    if (dirty) {
      safeWriteFile(storePath, JSON.stringify(normalized, null, 2));
    }
    return normalized;
  } catch {
    const initial = createInitialSeedData();
    globalThis.__hexoraMemoryStore = initial;
    safeWriteFile(storePath, JSON.stringify(initial, null, 2));
    return initial;
  }
}

export function writeLocalStore(state: LocalDatabaseState): void {
  globalThis.__hexoraMemoryStore = state;
  if (!ensureDirs()) return;
  const { storePath } = getPaths();
  safeWriteFile(storePath, JSON.stringify(state, null, 2));
}

export function saveLocalReceiptFile(
  filename: string,
  buffer: Buffer
): string {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!globalThis.__hexoraMemoryReceipts) {
    globalThis.__hexoraMemoryReceipts = new Map();
  }
  globalThis.__hexoraMemoryReceipts.set(safeName, buffer);

  if (ensureDirs()) {
    const { uploadsDir } = getPaths();
    try {
      fs.writeFileSync(path.join(uploadsDir, safeName), buffer);
    } catch {
      // memory fallback already populated
    }
  }
  return `/api/receipts/${encodeURIComponent(safeName)}`;
}

export function getLocalReceiptFilePath(filename: string): string | null {
  const safeName = path.basename(filename);
  const { uploadsDir } = getPaths();
  const fullPath = path.join(uploadsDir, safeName);
  if (!fs.existsSync(fullPath)) return null;
  return fullPath;
}

export function getLocalReceiptMemoryBuffer(filename: string): Buffer | null {
  const safeName = path.basename(filename);
  return globalThis.__hexoraMemoryReceipts?.get(safeName) ?? null;
}
