import crypto from "node:crypto";
import { Router } from "express";
import { getStore, updateStore } from "../storage/store.js";
import type { ApiPlaylist, ApiTrack, DeviceInfo, UserSettings } from "../types.js";

const router = Router();

const COLORS = ["#a855f7", "#22d3ee", "#84cc16", "#14b8a6", "#f59e0b", "#ec4899"];

router.get("/library", async (_req, res) => {
  const store = await getStore();
  res.json({
    user: store.user,
    settings: store.settings,
    playlists: store.playlists,
    likedTracks: store.likedTracks,
    likedIds: store.likedTracks.map((t) => t.id),
    history: store.history,
    devices: store.devices,
  });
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

  const id = `pl-${crypto.randomUUID().slice(0, 8)}`;
  const store = await getStore();
  const color = COLORS[store.playlists.length % COLORS.length];
  const initialTracks = Array.isArray(tracks) ? tracks : [];

  const created: ApiPlaylist = {
    id,
    title: cleanTitle,
    description: (description ?? "").trim(),
    owner: store.user?.name || "You",
    color,
    imageUrl: initialTracks[0]?.imageUrl,
    isUserOwned: true,
    tracks: initialTracks,
    songCount: initialTracks.length,
  };

  await updateStore((draft) => {
    draft.playlists.unshift(created);
  });

  res.status(201).json(created);
});

router.patch("/playlists/:id", async (req, res) => {
  const id = String(req.params.id);
  const { title, description } = req.body as { title?: string; description?: string };
  let updatedPlaylist: ApiPlaylist | undefined;

  await updateStore((draft) => {
    const pl = draft.playlists.find((p) => p.id === id);
    if (!pl) return;
    if (typeof title === "string" && title.trim()) pl.title = title.trim();
    if (typeof description === "string") pl.description = description.trim();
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
  await updateStore((draft) => {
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
  await updateStore((draft) => {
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

  await updateStore((draft) => {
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

  let isLiked = false;
  const next = await updateStore((draft) => {
    const idx = draft.likedTracks.findIndex((t) => t.id === track.id);
    if (idx >= 0) {
      draft.likedTracks.splice(idx, 1);
      isLiked = false;
    } else {
      draft.likedTracks.unshift(track);
      isLiked = true;
    }
  });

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

  const store = await getStore();
  if (store.settings.privateSession) {
    res.json({ history: store.history });
    return;
  }

  const next = await updateStore((draft) => {
    draft.history = draft.history.filter((h) => h.track.id !== track.id);
    draft.history.unshift({
      id: `hist-${Date.now()}`,
      playedAt: new Date().toISOString(),
      track,
    });
    draft.history = draft.history.slice(0, 50);
  });

  res.json({ history: next.history });
});

router.delete("/history", async (_req, res) => {
  const next = await updateStore((draft) => {
    draft.history = [];
  });
  res.json({ history: next.history });
});

router.patch("/settings", async (req, res) => {
  const patch = req.body as Partial<UserSettings>;
  const next = await updateStore((draft) => {
    if (patch.audioQuality && ["96kbps", "160kbps", "320kbps"].includes(patch.audioQuality)) {
      draft.settings.audioQuality = patch.audioQuality;
    }
    if (typeof patch.crossfadeSeconds === "number" && patch.crossfadeSeconds >= 0 && patch.crossfadeSeconds <= 12) {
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
  res.json({ settings: next.settings });
});

router.get("/auth/me", async (_req, res) => {
  const store = await getStore();
  res.json({ user: store.user });
});

router.post("/auth/login", async (req, res) => {
  const { email, password, name } = req.body as {
    email?: string;
    password?: string;
    name?: string;
  };
  const cleanEmail = (email ?? "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    res.status(400).json({ error: "Please enter a valid email address" });
    return;
  }
  if (!password || password.length < 4) {
    res.status(400).json({ error: "Password must be at least 4 characters" });
    return;
  }

  const derivedName =
    (name ?? "").trim() ||
    cleanEmail
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const next = await updateStore((draft) => {
    draft.user = {
      id: `usr-${crypto.createHash("sha256").update(cleanEmail).digest("hex").slice(0, 10)}`,
      name: derivedName,
      email: cleanEmail,
      plan: "Pulsebox + JioSaavn",
      signedIn: true,
    };
  });

  res.json({ user: next.user });
});

router.post("/auth/logout", async (_req, res) => {
  await updateStore((draft) => {
    draft.user = null;
  });
  res.json({ user: null });
});

router.post("/devices/active", async (req, res) => {
  const { id } = req.body as { id?: string };
  if (!id) {
    res.status(400).json({ error: "Device id is required" });
    return;
  }
  const next = await updateStore((draft) => {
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
    name: cleanName,
    kind: kind === "Phone" || kind === "Speaker" ? kind : "Computer",
    active: false,
  };
  const next = await updateStore((draft) => {
    draft.devices.push(device);
  });
  res.status(201).json({ devices: next.devices });
});

export default router;
