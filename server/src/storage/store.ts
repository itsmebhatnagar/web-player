import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ApiPlaylist,
  ApiTrack,
  DeviceInfo,
  HistoryRecord,
  PlaybackEvent,
  UserSettings,
} from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "paradox-data")
  : path.resolve(__dirname, "../../data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

export const GUEST_KEY = "guest";

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  plan: string;
  createdAt: string;
}

export interface UserBucket {
  settings: UserSettings;
  playlists: ApiPlaylist[];
  likedTracks: ApiTrack[];
  history: HistoryRecord[];
  devices: DeviceInfo[];
  events: PlaybackEvent[];
  recommendations: { id: string; title: string; reason: string; trackIds: string[]; savedAt: string }[];
}

export interface SessionRecord {
  userId: string;
  createdAt: string;
}

export interface PersistedStore {
  version: 2;
  users: StoredUser[];
  sessions: Record<string, SessionRecord>;
  buckets: Record<string, UserBucket>;
}

export const DEFAULT_SETTINGS: UserSettings = {
  audioQuality: "320kbps",
  crossfadeSeconds: 0,
  normalizeVolume: true,
  privateSession: false,
  language: "hindi,english",
};

export function createDefaultBucket(): UserBucket {
  return {
    settings: { ...DEFAULT_SETTINGS },
    playlists: [],
    likedTracks: [],
    history: [],
    devices: [
      {
        id: "web-player",
        name: "This web browser",
        kind: "Computer",
        active: true,
      },
    ],
    events: [],
    recommendations: [],
  };
}

function normalizeBucket(raw: Partial<UserBucket> | undefined): UserBucket {
  const fallback = createDefaultBucket();
  if (!raw) return fallback;
  return {
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
    playlists: Array.isArray(raw.playlists) ? raw.playlists : [],
    likedTracks: Array.isArray(raw.likedTracks) ? raw.likedTracks : [],
    history: Array.isArray(raw.history) ? raw.history : [],
    devices:
      Array.isArray(raw.devices) && raw.devices.length > 0 ? raw.devices : fallback.devices,
    events: Array.isArray(raw.events) ? raw.events : [],
    recommendations: Array.isArray(raw.recommendations) ? raw.recommendations : [],
  };
}

import { isPostgresEnabled, initPostgresSchema, pgLoadAll, pgWriteChanges } from "./pg.js";

let cache: PersistedStore | null = null;
let writeQueue: Promise<void> = Promise.resolve();
let lastPersistedKeys: Map<string, string> | null = null;

function storeToRows(data: PersistedStore): Map<string, unknown> {
  const rows = new Map<string, unknown>();
  rows.set("users", data.users);
  rows.set("sessions", data.sessions);
  for (const [key, bucket] of Object.entries(data.buckets)) {
    rows.set(`bucket:${key}`, bucket);
  }
  return rows;
}

function rowsToStore(entries: Array<{ key: string; value: unknown }>): PersistedStore {
  const store: PersistedStore = {
    version: 2,
    users: [],
    sessions: {},
    buckets: { [GUEST_KEY]: createDefaultBucket() },
  };
  for (const { key, value } of entries) {
    if (key === "users" && Array.isArray(value)) {
      store.users = value as PersistedStore["users"];
    } else if (key === "sessions" && value && typeof value === "object") {
      store.sessions = value as PersistedStore["sessions"];
    } else if (key.startsWith("bucket:")) {
      store.buckets[key.slice("bucket:".length)] = normalizeBucket(value as Partial<UserBucket>);
    }
  }
  ensureGuest(store);
  return store;
}

async function loadFromPostgres(): Promise<PersistedStore> {
  await initPostgresSchema();
  const entries = await pgLoadAll();
  if (entries.length === 0) {
    const fresh: PersistedStore = {
      version: 2,
      users: [],
      sessions: {},
      buckets: { [GUEST_KEY]: createDefaultBucket() },
    };
    cache = fresh;
    await persistStore(fresh);
    return fresh;
  }
  const store = rowsToStore(entries);
  lastPersistedKeys = new Map(entries.map((e) => [e.key, JSON.stringify(e.value)]));
  cache = store;
  return store;
}

interface LegacyStore {
  user?: unknown;
  settings?: UserSettings;
  playlists?: ApiPlaylist[];
  likedTracks?: ApiTrack[];
  history?: HistoryRecord[];
  devices?: DeviceInfo[];
}

async function loadStore(): Promise<PersistedStore> {
  if (cache) return cache;
  if (isPostgresEnabled) return loadFromPostgres();
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<PersistedStore> & LegacyStore;
    if (parsed.version === 2 && parsed.buckets) {
      const buckets: Record<string, UserBucket> = {};
      for (const [key, bucket] of Object.entries(parsed.buckets)) {
        buckets[key] = normalizeBucket(bucket);
      }
      buckets[GUEST_KEY] = buckets[GUEST_KEY] ?? createDefaultBucket();
      cache = {
        version: 2,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        sessions: parsed.sessions ?? {},
        buckets,
      };
    } else {
      // v1 store: one implicit user. Fold everything into the guest bucket.
      cache = {
        version: 2,
        users: [],
        sessions: {},
        buckets: { [GUEST_KEY]: normalizeBucket(parsed as Partial<UserBucket>) },
      };
      await persistStore(cache);
    }
  } catch {
    cache = {
      version: 2,
      users: [],
      sessions: {},
      buckets: { [GUEST_KEY]: createDefaultBucket() },
    };
    await persistStore(cache);
  }
  return cache;
}

async function persistStore(data: PersistedStore): Promise<void> {
  if (isPostgresEnabled) {
    const rows = storeToRows(data);
    const serialized = new Map<string, string>();
    const upserts: Array<{ key: string; value: unknown }> = [];
    for (const [key, value] of rows) {
      const json = JSON.stringify(value);
      serialized.set(key, json);
      if (!lastPersistedKeys || lastPersistedKeys.get(key) !== json) {
        upserts.push({ key, value });
      }
    }
    const deletes: string[] = [];
    if (lastPersistedKeys) {
      for (const key of lastPersistedKeys.keys()) {
        if (!rows.has(key)) deletes.push(key);
      }
    }
    if (upserts.length === 0 && deletes.length === 0) return;
    writeQueue = writeQueue.then(() => pgWriteChanges(upserts, deletes));
    await writeQueue;
    lastPersistedKeys = serialized;
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  writeQueue = writeQueue.then(() =>
    fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf-8"),
  );
  await writeQueue;
}

export function storageBackend(): "postgres" | "file" {
  return isPostgresEnabled ? "postgres" : "file";
}

export async function getRawStore(): Promise<PersistedStore> {
  return loadStore();
}

export async function updateRawStore(
  mutator: (draft: PersistedStore) => void,
): Promise<PersistedStore> {
  const current = await loadStore();
  const cloned = structuredClone(current);
  mutator(cloned);
  ensureGuest(cloned);
  cache = cloned;
  await persistStore(cloned);
  return cloned;
}

function ensureGuest(draft: PersistedStore) {
  if (!draft.buckets[GUEST_KEY]) draft.buckets[GUEST_KEY] = createDefaultBucket();
}

export function parseSessionToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [name, ...rest] = part.trim().split("=");
    if (name === "pb_session") return decodeURIComponent(rest.join("=")) || null;
  }
  return null;
}

export async function resolveSession(cookieHeader?: string): Promise<{
  bucketKey: string;
  user: StoredUser | null;
  token: string | null;
}> {
  const data = await loadStore();
  const token = parseSessionToken(cookieHeader);
  if (token) {
    const session = data.sessions[token];
    const user = session ? data.users.find((u) => u.id === session.userId) : undefined;
    if (session && user) {
      return { bucketKey: user.id, user, token };
    }
  }
  return { bucketKey: GUEST_KEY, user: null, token: null };
}

export async function getBucket(cookieHeader?: string): Promise<UserBucket> {
  const data = await loadStore();
  const { bucketKey } = await resolveSession(cookieHeader);
  return data.buckets[bucketKey] ?? data.buckets[GUEST_KEY] ?? createDefaultBucket();
}

export async function updateBucket(
  cookieHeader: string | undefined,
  mutator: (draft: UserBucket) => void,
): Promise<UserBucket> {
  const { bucketKey } = await resolveSession(cookieHeader);
  let next: UserBucket = createDefaultBucket();
  await updateRawStore((draft) => {
    const bucket = draft.buckets[bucketKey] ?? createDefaultBucket();
    mutator(bucket);
    draft.buckets[bucketKey] = bucket;
    next = bucket;
  });
  return next;
}

/** Move anonymous (guest) listening data into a freshly created account, then reset the guest. */
export function adoptGuestBucket(draft: PersistedStore, userId: string) {
  const guest = draft.buckets[GUEST_KEY];
  const target = draft.buckets[userId] ?? createDefaultBucket();
  if (guest) {
    const likedIds = new Set(target.likedTracks.map((t) => t.id));
    target.likedTracks = [
      ...guest.likedTracks.filter((t) => !likedIds.has(t.id)),
      ...target.likedTracks,
    ];
    const plTitles = new Set(target.playlists.map((p) => p.title.toLowerCase()));
    target.playlists = [
      ...guest.playlists.filter((p) => !plTitles.has(p.title.toLowerCase())),
      ...target.playlists,
    ];
    target.history = [...guest.history, ...target.history]
      .sort((a, b) => b.playedAt.localeCompare(a.playedAt))
      .slice(0, 50);
    target.events = [...guest.events, ...target.events].slice(-400);
    target.settings = { ...guest.settings, ...target.settings };
    if (guest.settings.language && guest.settings.language !== DEFAULT_SETTINGS.language) {
      target.settings.language = guest.settings.language;
    }
  }
  draft.buckets[userId] = target;
  draft.buckets[GUEST_KEY] = createDefaultBucket();
}

export function toPublicUser(user: StoredUser | null) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    plan: user.plan,
    signedIn: true,
  };
}
