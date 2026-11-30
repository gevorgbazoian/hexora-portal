import fs from "fs";
import path from "path";
import { generateManageToken } from "@/lib/organizer-auth";
import { createInitialSeedData, LocalDatabaseState } from "./seed";

const DATA_DIR = path.join(process.cwd(), ".hexora-data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function readLocalStore(): LocalDatabaseState {
  ensureDirs();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
    if (!Array.isArray(parsed.events)) {
      const initial = createInitialSeedData();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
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
    const events = parsed.events.map((ev) => {
      const next = { ...ev };
      if (!next.manage_token) {
        next.manage_token = generateManageToken();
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
          return next;
        })
      : [];

    const normalized: LocalDatabaseState = {
      organizers,
      events,
      slots: Array.isArray(parsed.slots) ? parsed.slots : [],
      bookings_passes,
    };

    if (dirty) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(normalized, null, 2), "utf8");
    }
    return normalized;
  } catch {
    const initial = createInitialSeedData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

export function writeLocalStore(state: LocalDatabaseState): void {
  ensureDirs();
  fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf8");
}

export function saveLocalReceiptFile(
  filename: string,
  buffer: Buffer
): string {
  ensureDirs();
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fullPath = path.join(UPLOADS_DIR, safeName);
  fs.writeFileSync(fullPath, buffer);
  return `/api/receipts/${encodeURIComponent(safeName)}`;
}

export function getLocalReceiptFilePath(filename: string): string | null {
  const safeName = path.basename(filename);
  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (!fs.existsSync(fullPath)) return null;
  return fullPath;
}
