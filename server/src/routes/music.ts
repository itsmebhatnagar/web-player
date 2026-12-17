import { Router } from "express";
import { SDKError } from "@saavn-labs/sdk";
import { resolveStreamUrls } from "../config/saavn.js";
import {
  getAlbumById,
  getArtistById,
  getHomeFeed,
  getPodcastById,
  getPodcastDirectory,
  getRadioTracks,
  getSaavnPlaylistById,
  getSongById,
  getSongLyrics,
  searchCatalog,
} from "../services/saavnService.js";
import { getBucket } from "../storage/store.js";
import type { AudioQuality } from "../types.js";

const router = Router();

router.get("/home", async (req, res) => {
  const store = await getBucket(req.headers.cookie);
  const language =
    typeof req.query.language === "string" && req.query.language.trim()
      ? req.query.language.trim()
      : store.settings.language;

  const data = await getHomeFeed(language);
  res.json(data);
});

router.get("/search", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const limit = Number(req.query.limit) || 15;
  const results = await searchCatalog(q, Math.min(Math.max(limit, 1), 30));
  res.json(results);
});

router.get("/songs/:id", async (req, res) => {
  const store = await getBucket(req.headers.cookie);
  const quality = (req.query.quality as AudioQuality) || store.settings.audioQuality;
  const song = await getSongById(String(req.params.id), quality);
  if (!song) {
    res.status(404).json({ error: "Song not found" });
    return;
  }
  res.json(song);
});

router.get("/songs/:id/stream", async (req, res) => {
  const store = await getBucket(req.headers.cookie);
  const quality = (req.query.quality as AudioQuality) || store.settings.audioQuality;
  const song = await getSongById(String(req.params.id), quality);
  if (!song) {
    res.status(404).json({ error: "Song not found" });
    return;
  }
  if (song.encryptedMediaUrl) {
    const resolved = await resolveStreamUrls(song.encryptedMediaUrl, quality);
    res.json({
      id: song.id,
      streamUrl: resolved.streamUrl ?? song.previewUrl,
      streamUrls: resolved.streamUrls,
    });
    return;
  }
  res.json({
    id: song.id,
    streamUrl: song.streamUrl ?? song.previewUrl,
    streamUrls: song.streamUrls ?? [],
  });
});

router.get("/songs/:id/lyrics", async (req, res) => {
  const lyrics = await getSongLyrics(String(req.params.id));
  res.json(lyrics);
});

router.get("/albums/:id", async (req, res) => {
  try {
    const album = await getAlbumById(String(req.params.id));
    res.json(album);
  } catch (err) {
    if (err instanceof SDKError) {
      res.status(404).json({ error: "Album not found" });
      return;
    }
    throw err;
  }
});

router.get("/artists/:id", async (req, res) => {
  try {
    const artist = await getArtistById(String(req.params.id));
    res.json(artist);
  } catch (err) {
    if (err instanceof SDKError) {
      res.status(404).json({ error: "Artist not found" });
      return;
    }
    throw err;
  }
});

router.get("/playlists/:id", async (req, res) => {
  const id = String(req.params.id);
  const store = await getBucket(req.headers.cookie);
  const local = store.playlists.find((p) => p.id === id);
  if (local) {
    res.json(local);
    return;
  }
  try {
    const playlist = await getSaavnPlaylistById(id);
    res.json(playlist);
  } catch (err) {
    if (err instanceof SDKError) {
      res.status(404).json({ error: "Playlist not found" });
      return;
    }
    throw err;
  }
});

router.get("/radio/:id", async (req, res) => {
  const station = await getRadioTracks(String(req.params.id));
  res.json(station);
});

router.get("/podcasts", async (_req, res) => {
  const directory = await getPodcastDirectory();
  res.json(directory);
});

router.get("/podcasts/:id", async (req, res) => {
  try {
    const podcast = await getPodcastById(String(req.params.id));
    res.json(podcast);
  } catch {
    res.status(404).json({ error: "Podcast show not found" });
  }
});

export default router;
