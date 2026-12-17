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
  PlaybackAction,
  Playlist,
  RecommendationPayload,
  ThemeMode,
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
  isGuest: boolean;
  settings: UserSettings;
  devices: DeviceInfo[];
  libraryReady: boolean;
  recommendations: RecommendationPayload | null;
  recommendationsLoading: boolean;
  recommendationsError: string | null;
  reasons: Record<string, string>;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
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
  refreshRecommendations: (force?: boolean) => Promise<void>;
  createPlaylist: (payload: { title: string; description?: string; tracks?: Track[] }) => Promise<Playlist>;
  updatePlaylist: (id: string, payload: { title?: string; description?: string }) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, track: Track) => Promise<Playlist>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<Playlist>;
  clearHistory: () => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: { email: string; password: string; name?: string }) => Promise<void>;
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

function readInitialTheme(): ThemeMode {
  if (typeof document === "undefined") return "light";
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "dark" ? "dark" : "light";
}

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
  const shuffleHistory = useRef<string[]>([]);
  const [repeat, setRepeat] = useState<"off" | "all" | "one">("off");

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isGuest, setIsGuest] = useState(true);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [libraryReady, setLibraryReady] = useState(false);

  const [recommendations, setRecommendations] = useState<RecommendationPayload | null>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState<string | null>(null);
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playRequestId = useRef(0);
  const progressRef = useRef(0);
  const recRefreshTimer = useRef<number | null>(null);
  const fadeTimer = useRef<number | null>(null);
  const stateRef = useRef({ current, queue, shuffle, repeat, settings, isPlaying, volume, muted });
  stateRef.current = { current, queue, shuffle, repeat, settings, isPlaying, volume, muted };

  const liked = useMemo(() => new Set(likedTracks.map((t) => t.id)), [likedTracks]);

  const reasons = useMemo(() => {
    const map: Record<string, string> = {};
    recommendations?.sections.forEach((section) => {
      section.tracks.forEach((track) => {
        if (!map[track.id]) map[track.id] = section.reason;
      });
    });
    return map;
  }, [recommendations]);

  const refreshLibrary = useCallback(async () => {
    try {
      const data = await api.getLibrary();
      setUser(data.user);
      setIsGuest(data.isGuest ?? !data.user);
      setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...data.settings }));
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

  const refreshRecommendations = useCallback(async (force = false) => {
    setRecommendationsLoading(true);
    setRecommendationsError(null);
    try {
      const payload = await api.getRecommendations(force);
      setRecommendations(payload);
    } catch (err) {
      setRecommendationsError(
        err instanceof Error ? err.message : "Could not build recommendations",
      );
    } finally {
      setRecommendationsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshLibrary();
    void refreshRecommendations();
  }, [refreshLibrary, refreshRecommendations]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("paradox-theme", theme);
    } catch {
      /* storage unavailable: theme still applies for this session */
    }
  }, [theme]);

  const sendEvent = useCallback((action: PlaybackAction, track: Track, position?: number) => {
    if (track.type === "episode") return;
    api.recordEvent(action, track, position).catch(() => {});
  }, []);

  const scheduleRecommendationRefresh = useCallback(() => {
    if (recRefreshTimer.current) window.clearTimeout(recRefreshTimer.current);
    recRefreshTimer.current = window.setTimeout(() => {
      void refreshRecommendations(true);
    }, 1200);
  }, [refreshRecommendations]);

  const startPlayback = useCallback(
    async (track: Track, nextQueue?: Track[]) => {
      const reqId = ++playRequestId.current;

      // Leaving a track early counts as a skip signal for the recommendation engine.
      const prevCur = stateRef.current.current;
      if (prevCur && prevCur.id !== track.id && stateRef.current.isPlaying) {
        const prevDuration = prevCur.duration || 1;
        const pos = progressRef.current;
        if (pos > 2 && pos / prevDuration < 0.3) {
          sendEvent("skip", prevCur, pos);
        }
      }

      if (nextQueue) setQueue(nextQueue);
      else if (!stateRef.current.queue.some((t) => t.id === track.id)) {
        setQueue((prev) => (prev.length ? prev : [track]));
      }

      setCurrent(track);
      progressRef.current = 0;
      setProgress(0);
      setDuration(track.duration || 0);
      setAudioError(null);
      setIsLoadingAudio(true);

      let resolvedTrack = track;
      let streamUrl = track.streamUrl;

      if (!streamUrl && track.type !== "episode") {
        try {
          const res = await api.getSongStream(track.id, stateRef.current.settings.audioQuality);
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

      audio.src = /^https?:\/\//.test(streamUrl)
        ? `/api/stream?url=${encodeURIComponent(streamUrl)}`
        : streamUrl;
      audio.currentTime = 0;

      try {
        // Crossfade in: start quiet and rise to the listening volume.
        const crossfade = stateRef.current.settings.crossfadeSeconds;
        const targetVolume = stateRef.current.muted ? 0 : stateRef.current.volume;
        if (crossfade > 0) {
          audio.volume = 0;
          if (fadeTimer.current) window.clearInterval(fadeTimer.current);
          const rampMs = Math.min(crossfade, 2) * 1000;
          const started = performance.now();
          fadeTimer.current = window.setInterval(() => {
            const t = Math.min(1, (performance.now() - started) / rampMs);
            audio.volume = targetVolume * t;
            if (t >= 1 && fadeTimer.current) {
              window.clearInterval(fadeTimer.current);
              fadeTimer.current = null;
            }
          }, 40);
        }
        await audio.play();
        if (playRequestId.current !== reqId) return;
        setIsPlaying(true);
        setIsLoadingAudio(false);
        if (track.type !== "episode") {
          sendEvent("start", resolvedTrack);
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
    },
    [sendEvent],
  );

  const next = useCallback(async () => {
    const { current: cur, queue: q, shuffle: shuf, repeat: rep } = stateRef.current;
    if (!q.length) return;

    if (shuf && q.length > 1) {
      const queueIds = new Set(q.map((t) => t.id));
      let played = shuffleHistory.current.filter((id) => queueIds.has(id));
      let candidates = q.filter((t) => t.id !== cur?.id && !played.includes(t.id));
      if (candidates.length === 0) {
        if (rep === "all") {
          played = cur ? [cur.id] : [];
          candidates = q.filter((t) => t.id !== cur?.id);
        } else {
          shuffleHistory.current = [];
          setIsPlaying(false);
          return;
        }
      }
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick) {
        shuffleHistory.current = [...played, pick.id];
        await startPlayback(pick);
      }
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

    const onTimeUpdate = () => {
      setProgress(audio.currentTime || 0);
      progressRef.current = audio.currentTime || 0;
      const crossfade = stateRef.current.settings.crossfadeSeconds;
      if (crossfade > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
        const remaining = audio.duration - audio.currentTime;
        const base = stateRef.current.muted ? 0 : stateRef.current.volume;
        if (remaining < crossfade) {
          audio.volume = base * Math.max(0, remaining / crossfade);
        } else if (!fadeTimer.current) {
          audio.volume = base;
        }
      }
    };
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
      const { repeat: rep, current: cur } = stateRef.current;
      if (rep === "one") {
        audio.currentTime = 0;
        void audio.play().catch(() => {});
        return;
      }
      if (cur) sendEvent("complete", cur, cur.duration);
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
      if (fadeTimer.current) window.clearInterval(fadeTimer.current);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("ended", onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next, sendEvent]);

  useEffect(() => {
    if (audioRef.current && !fadeTimer.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const prev = useCallback(async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      progressRef.current = 0;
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
    const max =
      audio && Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : stateRef.current.current?.duration || 0;
    const clamped = Math.min(max, Math.max(0, seconds));
    if (audio) audio.currentTime = clamped;
    progressRef.current = clamped;
    setProgress(clamped);
  }, []);

  // OS media keys, lock-screen art and the browser media panel.
  useEffect(() => {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    if (!current) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artistName,
      album: current.albumTitle || "Paradox",
      artwork: current.imageUrl
        ? [
            {
              src: /^https?:\/\//.test(current.imageUrl)
                ? `/api/image?url=${encodeURIComponent(current.imageUrl)}`
                : current.imageUrl,
              sizes: "512x512",
              type: "image/jpeg",
            },
          ]
        : [],
    });
  }, [current]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.playbackState = current ? (isPlaying ? "playing" : "paused") : "none";
    } catch {
      /* unsupported playbackState */
    }
  }, [isPlaying, current]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const safe = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* action not supported by this browser */
      }
    };
    safe("play", () => toggle());
    safe("pause", () => toggle());
    safe("previoustrack", () => void prev());
    safe("nexttrack", () => void next());
    safe("seekto", (details) => {
      if (typeof details.seekTime === "number") seek(details.seekTime);
    });
    return () => {
      safe("play", null);
      safe("pause", null);
      safe("previoustrack", null);
      safe("nexttrack", null);
      safe("seekto", null);
    };
  }, [toggle, next, prev, seek]);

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
      isGuest,
      settings,
      devices,
      libraryReady,
      recommendations,
      recommendationsLoading,
      recommendationsError,
      reasons,
      theme,
      setTheme: setThemeState,
      toggleTheme: () => setThemeState((t) => (t === "dark" ? "light" : "dark")),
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
        scheduleRecommendationRefresh();
      },
      toggleShuffle: () => {
        shuffleHistory.current = [];
        setShuffle((v) => !v);
      },
      cycleRepeat: () => setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off")),
      refreshLibrary,
      refreshRecommendations,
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
        void refreshRecommendations(true);
      },
      updateSettings: async (patch) => {
        const res = await api.updateSettings(patch);
        setSettings(res.settings);
        if (patch.language) void refreshRecommendations(true);
      },
      login: async (payload) => {
        const res = await api.login(payload);
        setUser(res.user);
        setIsGuest(false);
        await refreshLibrary();
        void refreshRecommendations(true);
      },
      register: async (payload) => {
        const res = await api.register(payload);
        setUser(res.user);
        setIsGuest(false);
        await refreshLibrary();
        void refreshRecommendations(true);
      },
      logout: async () => {
        await api.logout();
        setUser(null);
        setIsGuest(true);
        await refreshLibrary();
        void refreshRecommendations(true);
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
      isGuest,
      settings,
      devices,
      libraryReady,
      recommendations,
      recommendationsLoading,
      recommendationsError,
      reasons,
      theme,
      startPlayback,
      toggle,
      next,
      prev,
      seek,
      refreshLibrary,
      refreshRecommendations,
      scheduleRecommendationRefresh,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
