import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api } from "../lib/api";
import type {
  DeviceInfo,
  HistoryItem,
  Playlist,
  Track,
  UserProfile,
  UserSettings,
} from "../types";

interface PlayerState {
  current?: Track;
  queue: Track[];
  isPlaying: boolean;
  isLoadingAudio: boolean;
  audioError: string | null;
  progress: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: "off" | "all" | "one";
  liked: Set<string>;
  likedTracks: Track[];
  playlists: Playlist[];
  history: HistoryItem[];
  user: UserProfile | null;
  settings: UserSettings;
  devices: DeviceInfo[];
  libraryReady: boolean;
  playTrack: (track: Track, queue?: Track[]) => Promise<void>;
  playQueue: (tracks: Track[], startId?: string) => Promise<void>;
  addToQueue: (track: Track) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  toggle: () => void;
  next: () => Promise<void>;
  prev: () => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleLike: (track: Track) => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  refreshLibrary: () => Promise<void>;
  createPlaylist: (payload: { title: string; description?: string; tracks?: Track[] }) => Promise<Playlist>;
  updatePlaylist: (id: string, payload: { title?: string; description?: string }) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<Playlist>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<Playlist>;
  clearHistory: () => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  login: (payload: { email: string; password: string; name?: string }) => Promise<void>;
  logout: () => Promise<void>;
  setActiveDevice: (id: string) => Promise<void>;
  addDevice: (payload: { name: string; kind: DeviceInfo["kind"] }) => Promise<void>;
}

const DEFAULT_SETTINGS: UserSettings = {
  audioQuality: "320kbps",
  crossfadeSeconds: 0,
  normalizeVolume: true,
  privateSession: false,
  language: "hindi,english",
};

const PlayerContext = createContext<PlayerState | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<Track | undefined>(undefined);
  const [queue, setQueue] = useState<Track[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<"off" | "all" | "one">("off");

  const [user, setUser] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [libraryReady, setLibraryReady] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playRequestId = useRef(0);
  const stateRef = useRef({ current, queue, shuffle, repeat, settings });
  stateRef.current = { current, queue, shuffle, repeat, settings };

  const liked = useMemo(() => new Set(likedTracks.map((t) => t.id)), [likedTracks]);

  const refreshLibrary = useCallback(async () => {
    try {
      const data = await api.getLibrary();
      setUser(data.user);
      setSettings(data.settings);
      setPlaylists(data.playlists);
      setLikedTracks(data.likedTracks);
      setHistory(data.history);
      setDevices(data.devices);
    } catch (err) {
      console.error("Failed to load library:", err);
    } finally {
      setLibraryReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  const startPlayback = useCallback(async (track: Track, nextQueue?: Track[]) => {
    const reqId = ++playRequestId.current;
    if (nextQueue) setQueue(nextQueue);
    else if (!stateRef.current.queue.some((t) => t.id === track.id)) {
      setQueue((prev) => (prev.length ? prev : [track]));
    }

    setCurrent(track);
    setProgress(0);
    setDuration(track.duration || 0);
    setAudioError(null);
    setIsLoadingAudio(true);

    let resolvedTrack = track;
    let streamUrl = track.streamUrl;

    if (!streamUrl && track.type !== "episode") {
      try {
        const res = await api.getSongStream(
          track.id,
          stateRef.current.settings.audioQuality,
        );
        if (playRequestId.current !== reqId) return;
        streamUrl = res.streamUrl;
        resolvedTrack = {
          ...track,
          streamUrl: res.streamUrl,
          streamUrls: res.streamUrls,
        };
        setCurrent(resolvedTrack);
      } catch (err) {
        if (playRequestId.current !== reqId) return;
        setIsLoadingAudio(false);
        setIsPlaying(false);
        setAudioError(err instanceof Error ? err.message : "Failed to load audio stream");
        return;
      }
    } else if (track.streamUrls?.length && track.type !== "episode") {
      const preferred = track.streamUrls.find(
        (s) => s.bitrate === stateRef.current.settings.audioQuality,
      );
      if (preferred) streamUrl = preferred.url;
    }

    if (!streamUrl) {
      setIsLoadingAudio(false);
      setIsPlaying(false);
      setAudioError("No playable audio stream available for this item");
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    audio.src = streamUrl;
    audio.currentTime = 0;

    try {
      await audio.play();
      if (playRequestId.current !== reqId) return;
      setIsPlaying(true);
      setIsLoadingAudio(false);
      if (track.type !== "episode") {
        api
          .recordHistory(resolvedTrack)
          .then((res) => setHistory(res.history))
          .catch(() => {});
      }
    } catch (err) {
      if (playRequestId.current !== reqId) return;
      setIsPlaying(false);
      setIsLoadingAudio(false);
      setAudioError(err instanceof Error ? err.message : "Playback blocked by browser");
    }
  }, []);

  const next = useCallback(async () => {
    const { current: cur, queue: q, shuffle: shuf, repeat: rep } = stateRef.current;
    if (!q.length) return;

    if (shuf && q.length > 1) {
      const candidates = q.filter((t) => t.id !== cur?.id);
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick) await startPlayback(pick);
      return;
    }

    const idx = cur ? q.findIndex((t) => t.id === cur.id) : -1;
    const nextTrack = q[idx + 1] ?? (rep === "all" || idx === -1 ? q[0] : undefined);
    if (nextTrack) {
      await startPlayback(nextTrack);
    } else {
      setIsPlaying(false);
    }
  }, [startPlayback]);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => setProgress(audio.currentTime || 0);
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      setIsLoadingAudio(false);
      setIsPlaying(false);
      setAudioError("Could not stream this track");
    };
    const onEnded = () => {
      const { repeat: rep } = stateRef.current;
      if (rep === "one") {
        audio.currentTime = 0;
        void audio.play().catch(() => {});
        return;
      }
      void next();
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.pause();
      audio.src = "";
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("ended", onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const prev = useCallback(async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setProgress(0);
      return;
    }
    const { current: cur, queue: q } = stateRef.current;
    if (!q.length) return;
    const idx = cur ? q.findIndex((t) => t.id === cur.id) : 0;
    const prevTrack = q[idx - 1] ?? q[q.length - 1];
    if (prevTrack) await startPlayback(prevTrack);
  }, [startPlayback]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !stateRef.current.current) return;
    if (audio.paused) {
      if (!audio.src && stateRef.current.current) {
        void startPlayback(stateRef.current.current);
      } else {
        void audio.play().catch((err) => {
          setAudioError(err instanceof Error ? err.message : "Playback failed");
        });
      }
    } else {
      audio.pause();
    }
  }, [startPlayback]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    const max = audio && Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : stateRef.current.current?.duration || 0;
    const clamped = Math.min(max, Math.max(0, seconds));
    if (audio) audio.currentTime = clamped;
    setProgress(clamped);
  }, []);

  const value = useMemo<PlayerState>(
    () => ({
      current,
      queue,
      isPlaying,
      isLoadingAudio,
      audioError,
      progress,
      duration: duration || current?.duration || 0,
      volume,
      muted,
      shuffle,
      repeat,
      liked,
      likedTracks,
      playlists,
      history,
      user,
      settings,
      devices,
      libraryReady,
      playTrack: startPlayback,
      playQueue: async (tracks, startId) => {
        if (!tracks.length) return;
        const start = (startId ? tracks.find((t) => t.id === startId) : undefined) ?? tracks[0];
        await startPlayback(start, tracks);
      },
      addToQueue: (track) => {
        setQueue((prev) => {
          if (prev.some((t) => t.id === track.id)) return prev;
          return [...prev, track];
        });
      },
      removeFromQueue: (id) => {
        setQueue((prev) => prev.filter((t) => t.id !== id));
      },
      clearQueue: () => {
        setQueue((prev) => (current ? prev.filter((t) => t.id === current.id) : []));
      },
      toggle,
      next,
      prev,
      seek,
      setVolume: (v) => {
        const clamped = Math.min(1, Math.max(0, v));
        setVolumeState(clamped);
        if (clamped > 0 && muted) setMuted(false);
      },
      toggleMute: () => setMuted((m) => !m),
      toggleLike: async (track) => {
        const res = await api.toggleLike(track);
        setLikedTracks(res.likedTracks);
      },
      toggleShuffle: () => setShuffle((v) => !v),
      cycleRepeat: () =>
        setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off")),
      refreshLibrary,
      createPlaylist: async (payload) => {
        const created = await api.createPlaylist(payload);
        setPlaylists((prev) => [created, ...prev]);
        return created;
      },
      updatePlaylist: async (id, payload) => {
        const updated = await api.updatePlaylist(id, payload);
        setPlaylists((prev) => prev.map((p) => (p.id === id ? updated : p)));
        return updated;
      },
      deletePlaylist: async (id) => {
        await api.deletePlaylist(id);
        setPlaylists((prev) => prev.filter((p) => p.id !== id));
      },
      addTrackToPlaylist: async (playlistId, track) => {
        const updated = await api.addTrackToPlaylist(playlistId, track);
        setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? updated : p)));
        return updated;
      },
      removeTrackFromPlaylist: async (playlistId, trackId) => {
        const updated = await api.removeTrackFromPlaylist(playlistId, trackId);
        setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? updated : p)));
        return updated;
      },
      clearHistory: async () => {
        const res = await api.clearHistory();
        setHistory(res.history);
      },
      updateSettings: async (patch) => {
        const res = await api.updateSettings(patch);
        setSettings(res.settings);
      },
      login: async (payload) => {
        const res = await api.login(payload);
        setUser(res.user);
      },
      logout: async () => {
        await api.logout();
        setUser(null);
      },
      setActiveDevice: async (id) => {
        const res = await api.setActiveDevice(id);
        setDevices(res.devices);
      },
      addDevice: async (payload) => {
        const res = await api.addDevice(payload);
        setDevices(res.devices);
      },
    }),
    [
      current,
      queue,
      isPlaying,
      isLoadingAudio,
      audioError,
      progress,
      duration,
      volume,
      muted,
      shuffle,
      repeat,
      liked,
      likedTracks,
      playlists,
      history,
      user,
      settings,
      devices,
      libraryReady,
      startPlayback,
      toggle,
      next,
      prev,
      seek,
      refreshLibrary,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
