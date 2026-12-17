import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ApiPlaylist,
  ApiTrack,
  DeviceInfo,
  HistoryRecord,
  UserProfile,
  UserSettings,
} from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../../data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

export interface PersistedStore {
  user: UserProfile | null;
  settings: UserSettings;
  playlists: ApiPlaylist[];
  likedTracks: ApiTrack[];
  history: HistoryRecord[];
  devices: DeviceInfo[];
}

const DEFAULT_STORE: PersistedStore = {
  user: null,
  settings: {
    audioQuality: "320kbps",
    crossfadeSeconds: 0,
    normalizeVolume: true,
    privateSession: false,
    language: "hindi,english",
  },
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
};

let cache: PersistedStore | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function ensureStoreLoaded(): Promise<PersistedStore> {
  if (cache) return cache;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    cache = {
      user: parsed.user ?? DEFAULT_STORE.user,
      settings: { ...DEFAULT_STORE.settings, ...(parsed.settings ?? {}) },
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
      likedTracks: Array.isArray(parsed.likedTracks) ? parsed.likedTracks : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      devices:
        Array.isArray(parsed.devices) && parsed.devices.length > 0
          ? parsed.devices
          : DEFAULT_STORE.devices,
    };
  } catch {
    cache = structuredClone(DEFAULT_STORE);
    await persistStore(cache);
  }
  return cache;
}

async function persistStore(data: PersistedStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  writeQueue = writeQueue.then(() =>
    fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf-8"),
  );
  await writeQueue;
}

export async function getStore(): Promise<PersistedStore> {
  return ensureStoreLoaded();
}

export async function updateStore(
  mutator: (draft: PersistedStore) => PersistedStore | void,
): Promise<PersistedStore> {
  const current = await ensureStoreLoaded();
  const cloned = structuredClone(current);
  const result = mutator(cloned);
  const next = result ?? cloned;
  cache = next;
  await persistStore(next);
  return next;
}
