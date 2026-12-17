import crypto from "node:crypto";
import { Router, type Request, type Response } from "express";
import {
  adoptGuestBucket,
  DEFAULT_SETTINGS,
  getBucket,
  getRawStore,
  resolveSession,
  toPublicUser,
  updateBucket,
  updateRawStore,
  type StoredUser,
} from "../storage/store.js";
import { buildRecommendations, invalidateRecommendations } from "../services/recommend.js";
import type {
  ApiPlaylist,
  ApiTrack,
  DeviceInfo,
  PlaybackAction,
  PlaybackEvent,
  UserSettings,
} from "../types.js";

const router = Router();

const COLORS = ["#1F6FEB", "#0F9D8A", "#B7791F", "#C2415B", "#5B5BD6", "#2C7A7B"];
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const VALID_ACTIONS: PlaybackAction[] = ["start", "complete", "skip", "like", "unlike"];

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers["x-forwarded-proto"] === "https";
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const secure = isHttpsRequest(req) ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `pb_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure}`,
  );
}

function clearSessionCookie(req: Request, res: Response) {
  const secure = isHttpsRequest(req) ? "; Secure" : "";
  res.setHeader("Set-Cookie", `pb_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPassword(password: string, user: StoredUser): boolean {
  const candidate = Buffer.from(hashPassword(password, user.salt), "hex");
  const expected = Buffer.from(user.passwordHash, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function createSession(draft: { sessions: Record<string, { userId: string; createdAt: string }> }, userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  draft.sessions[token] = { userId, createdAt: new Date().toISOString() };
  const entries = Object.entries(draft.sessions);
  if (entries.length > 200) {
    entries.sort((a, b) => a[1].createdAt.localeCompare(b[1].createdAt));
    for (const [stale] of entries.slice(0, entries.length - 200)) {
      delete draft.sessions[stale];
    }
  }
  return token;
}

function deriveName(email: string, name?: string) {
  return (
    (name ?? "").trim() ||
    email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

async function libraryPayload(cookieHeader?: string) {
  const { user, bucketKey } = await resolveSession(cookieHeader);
  const bucket = await getBucket(cookieHeader);
  return {
    user: toPublicUser(user),
    isGuest: !user,
    bucketKey,
    settings: bucket.settings,
    playlists: bucket.playlists,
    likedTracks: bucket.likedTracks,
    likedIds: bucket.likedTracks.map((t) => t.id),
    history: bucket.history,
    devices: bucket.devices,
  };
}

/* ----------------------------- Library ----------------------------- */

router.get("/library", async (req, res) => {
  res.json(await libraryPayload(req.headers.cookie));
});

router.post("/playlists", async (req, res) => {
  const { title, description, tracks } = req.body as {
    title?: string;
    description?: string;
    tracks?: ApiTrack[];
  };

  const cleanTitle = (title ?? "").trim();
  if (!cleanTitle) {
    res.status(400).json({ error: "Playlist title is required" });
    return;
  }
  if (cleanTitle.length > 80) {
    res.status(400).json({ error: "Playlist title must be 80 characters or fewer" });
    return;
  }

  const { user, bucketKey } = await resolveSession(req.headers.cookie);
  const bucket = await getBucket(req.headers.cookie);
  const id = `pl-${crypto.randomUUID().slice(0, 8)}`;
  const color = COLORS[bucket.playlists.length % COLORS.length];
  const initialTracks = Array.isArray(tracks) ? tracks : [];

  const created: ApiPlaylist = {
    id,
    title: cleanTitle,
    description: (description ?? "").trim(),
    owner: user?.name || "Guest",
    color,
    imageUrl: initialTracks[0]?.imageUrl,
    isUserOwned: true,
    tracks: initialTracks,
    songCount: initialTracks.length,
  };

  await updateBucket(req.headers.cookie, (draft) => {
    draft.playlists.unshift(created);
  });
  invalidateRecommendations(bucketKey);

  res.status(201).json(created);
});

router.patch("/playlists/:id", async (req, res) => {
  const id = String(req.params.id);
  const { title, description } = req.body as { title?: string; description?: string };
  let updatedPlaylist: ApiPlaylist | undefined;

  await updateBucket(req.headers.cookie, (draft) => {
    const pl = draft.playlists.find((p) => p.id === id);
    if (!pl) return;
    if (typeof title === "string" && title.trim()) pl.title = title.trim().slice(0, 80);
    if (typeof description === "string") pl.description = description.trim().slice(0, 300);
    updatedPlaylist = pl;
  });

  if (!updatedPlaylist) {
    res.status(404).json({ error: "User playlist not found" });
    return;
  }
  res.json(updatedPlaylist);
});

router.delete("/playlists/:id", async (req, res) => {
  const id = String(req.params.id);
  let removed = false;
  await updateBucket(req.headers.cookie, (draft) => {
    const idx = draft.playlists.findIndex((p) => p.id === id);
    if (idx >= 0) {
      draft.playlists.splice(idx, 1);
      removed = true;
    }
  });
  if (!removed) {
    res.status(404).json({ error: "User playlist not found" });
    return;
  }
  res.json({ ok: true });
});

router.post("/playlists/:id/tracks", async (req, res) => {
  const id = String(req.params.id);
  const { track } = req.body as { track?: ApiTrack };
  if (!track?.id) {
    res.status(400).json({ error: "Valid track object is required" });
    return;
  }

  let updatedPlaylist: ApiPlaylist | undefined;
  await updateBucket(req.headers.cookie, (draft) => {
    const pl = draft.playlists.find((p) => p.id === id);
    if (!pl) return;
    if (!pl.tracks.some((t) => t.id === track.id)) {
      pl.tracks.push(track);
      pl.songCount = pl.tracks.length;
      if (!pl.imageUrl && track.imageUrl) pl.imageUrl = track.imageUrl;
    }
    updatedPlaylist = pl;
  });

  if (!updatedPlaylist) {
    res.status(404).json({ error: "User playlist not found" });
    return;
  }
  res.json(updatedPlaylist);
});

router.delete("/playlists/:id/tracks/:trackId", async (req, res) => {
  const id = String(req.params.id);
  const trackId = String(req.params.trackId);
  let updatedPlaylist: ApiPlaylist | undefined;

  await updateBucket(req.headers.cookie, (draft) => {
    const pl = draft.playlists.find((p) => p.id === id);
    if (!pl) return;
    pl.tracks = pl.tracks.filter((t) => t.id !== trackId);
    pl.songCount = pl.tracks.length;
    updatedPlaylist = pl;
  });

  if (!updatedPlaylist) {
    res.status(404).json({ error: "User playlist not found" });
    return;
  }
  res.json(updatedPlaylist);
});

router.post("/liked", async (req, res) => {
  const { track } = req.body as { track?: ApiTrack };
  if (!track?.id) {
    res.status(400).json({ error: "Track is required" });
    return;
  }

  const { bucketKey } = await resolveSession(req.headers.cookie);
  let isLiked = false;
  const next = await updateBucket(req.headers.cookie, (draft) => {
    const idx = draft.likedTracks.findIndex((t) => t.id === track.id);
    if (idx >= 0) {
      draft.likedTracks.splice(idx, 1);
      isLiked = false;
    } else {
      draft.likedTracks.unshift(track);
      isLiked = true;
    }
  });
  invalidateRecommendations(bucketKey);

  res.json({
    liked: isLiked,
    likedTracks: next.likedTracks,
    likedIds: next.likedTracks.map((t) => t.id),
  });
});

router.post("/history", async (req, res) => {
  const { track } = req.body as { track?: ApiTrack };
  if (!track?.id) {
    res.status(400).json({ error: "Track is required" });
    return;
  }

  const { bucketKey } = await resolveSession(req.headers.cookie);
  const bucket = await getBucket(req.headers.cookie);
  if (bucket.settings.privateSession) {
    res.json({ history: bucket.history });
    return;
  }

  const next = await updateBucket(req.headers.cookie, (draft) => {
    draft.history = draft.history.filter((h) => h.track.id !== track.id);
    draft.history.unshift({
      id: `hist-${Date.now()}`,
      playedAt: new Date().toISOString(),
      track,
    });
    draft.history = draft.history.slice(0, 50);
  });
  invalidateRecommendations(bucketKey);

  res.json({ history: next.history });
});

router.delete("/history", async (req, res) => {
  const { bucketKey } = await resolveSession(req.headers.cookie);
  const next = await updateBucket(req.headers.cookie, (draft) => {
    draft.history = [];
  });
  invalidateRecommendations(bucketKey);
  res.json({ history: next.history });
});

router.patch("/settings", async (req, res) => {
  const patch = req.body as Partial<UserSettings>;
  const { bucketKey } = await resolveSession(req.headers.cookie);
  const next = await updateBucket(req.headers.cookie, (draft) => {
    if (patch.audioQuality && ["96kbps", "160kbps", "320kbps"].includes(patch.audioQuality)) {
      draft.settings.audioQuality = patch.audioQuality;
    }
    if (
      typeof patch.crossfadeSeconds === "number" &&
      patch.crossfadeSeconds >= 0 &&
      patch.crossfadeSeconds <= 12
    ) {
      draft.settings.crossfadeSeconds = patch.crossfadeSeconds;
    }
    if (typeof patch.normalizeVolume === "boolean") {
      draft.settings.normalizeVolume = patch.normalizeVolume;
    }
    if (typeof patch.privateSession === "boolean") {
      draft.settings.privateSession = patch.privateSession;
    }
    if (typeof patch.language === "string" && patch.language.trim()) {
      draft.settings.language = patch.language.trim();
    }
  });
  if (patch.language) invalidateRecommendations(bucketKey);
  res.json({ settings: next.settings });
});

/* ------------------------- Playback telemetry ------------------------- */

router.post("/events", async (req, res) => {
  const { action, track, position } = req.body as {
    action?: PlaybackAction;
    position?: number;
    track?: ApiTrack;
  };
  if (!action || !VALID_ACTIONS.includes(action)) {
    res.status(400).json({ error: "A valid playback action is required" });
    return;
  }
  if (!track?.id) {
    res.status(400).json({ error: "Track is required" });
    return;
  }

  const { bucketKey } = await resolveSession(req.headers.cookie);
  const bucket = await getBucket(req.headers.cookie);
  if (bucket.settings.privateSession) {
    res.json({ recorded: false, reason: "private-session" });
    return;
  }

  const event: PlaybackEvent = {
    id: `evt-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
    at: new Date().toISOString(),
    action,
    position: typeof position === "number" && Number.isFinite(position) ? Math.round(position) : undefined,
    duration: track.duration,
    track: {
      id: track.id,
      title: track.title?.slice(0, 160) ?? "",
      artistName: track.artistName?.slice(0, 120) ?? "",
      artistNames: (track.artists ?? [])
        .map((a) => a.name)
        .filter(Boolean)
        .slice(0, 6) as string[],
      albumTitle: track.albumTitle?.slice(0, 160),
      language: track.language,
      imageUrl: track.imageUrl,
      duration: track.duration,
    },
  };

  await updateBucket(req.headers.cookie, (draft) => {
    draft.events.push(event);
    if (draft.events.length > 400) draft.events = draft.events.slice(-400);
  });
  // A skip or completion meaningfully shifts taste; let the next fetch recompute.
  if (["skip", "complete", "like", "unlike"].includes(action)) {
    invalidateRecommendations(bucketKey);
  }
  res.json({ recorded: true });
});

/* ------------------------- Recommendations ------------------------- */

router.get("/recommendations", async (req, res) => {
  const { bucketKey } = await resolveSession(req.headers.cookie);
  const bucket = await getBucket(req.headers.cookie);
  const payload = await buildRecommendations(bucketKey, bucket, {
    force: req.query.refresh === "1",
  });
  res.json(payload);
});

/* ------------------------------- Auth ------------------------------- */

router.get("/auth/me", async (req, res) => {
  const { user } = await resolveSession(req.headers.cookie);
  res.json({ user: toPublicUser(user) });
});

router.post("/auth/register", async (req, res) => {
  const { name, email, password } = req.body as {
    name?: string;
    email?: string;
    password?: string;
  };
  const cleanEmail = (email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: "Enter a valid email address" });
    return;
  }
  if (!password || password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  const store = await getRawStore();
  if (store.users.some((u) => u.email === cleanEmail)) {
    res.status(409).json({ error: "An account with this email already exists. Sign in instead." });
    return;
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const newUser: StoredUser = {
    id: `usr-${crypto.randomUUID().slice(0, 12)}`,
    name: deriveName(cleanEmail, name),
    email: cleanEmail,
    passwordHash: hashPassword(password, salt),
    salt,
    plan: "Paradox Free · JioSaavn",
    createdAt: new Date().toISOString(),
  };

  let token = "";
  await updateRawStore((draft) => {
    draft.users.push(newUser);
    adoptGuestBucket(draft, newUser.id);
    token = createSession(draft, newUser.id);
  });
  setSessionCookie(req, res, token);
  res.status(201).json({ user: toPublicUser(newUser) });
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  const cleanEmail = (email ?? "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    res.status(400).json({ error: "Enter a valid email address" });
    return;
  }
  if (!password) {
    res.status(400).json({ error: "Password is required" });
    return;
  }

  const store = await getRawStore();
  const user = store.users.find((u) => u.email === cleanEmail);
  if (!user || !verifyPassword(password, user)) {
    res.status(401).json({ error: "Email or password is incorrect" });
    return;
  }

  let token = "";
  await updateRawStore((draft) => {
    token = createSession(draft, user.id);
  });
  setSessionCookie(req, res, token);
  res.json({ user: toPublicUser(user) });
});

router.post("/auth/logout", async (req, res) => {
  const token = req.headers.cookie
    ?.split(";")
    .map((p) => p.trim().split("="))
    .find(([k]) => k === "pb_session")?.[1];
  if (token) {
    await updateRawStore((draft) => {
      delete draft.sessions[decodeURIComponent(token)];
    });
  }
  clearSessionCookie(req, res);
  res.json({ user: null });
});

/* ------------------------------ Devices ------------------------------ */

router.post("/devices/active", async (req, res) => {
  const { id } = req.body as { id?: string };
  if (!id) {
    res.status(400).json({ error: "Device id is required" });
    return;
  }
  const next = await updateBucket(req.headers.cookie, (draft) => {
    draft.devices = draft.devices.map((d) => ({ ...d, active: d.id === id }));
  });
  res.json({ devices: next.devices });
});

router.post("/devices", async (req, res) => {
  const { name, kind } = req.body as { name?: string; kind?: DeviceInfo["kind"] };
  const cleanName = (name ?? "").trim();
  if (!cleanName) {
    res.status(400).json({ error: "Device name is required" });
    return;
  }
  const device: DeviceInfo = {
    id: `dev-${crypto.randomUUID().slice(0, 8)}`,
    name: cleanName.slice(0, 60),
    kind: kind === "Phone" || kind === "Speaker" ? kind : "Computer",
    active: false,
  };
  const next = await updateBucket(req.headers.cookie, (draft) => {
    draft.devices.push(device);
  });
  res.status(201).json({ devices: next.devices });
});

export { DEFAULT_SETTINGS };
export default router;
