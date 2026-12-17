import { Check, LogIn, LogOut, Moon, Shield, Sun, Trash2, UserRound } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page } from "../components/Page";
import { Spinner } from "../components/States";
import { usePlayer } from "../context/PlayerContext";
import type { AudioQuality, UserSettings } from "../types";

const QUALITIES: { value: AudioQuality; label: string; hint: string }[] = [
  { value: "96kbps", label: "Low", hint: "96 kbps · saves data" },
  { value: "160kbps", label: "Normal", hint: "160 kbps · balanced" },
  { value: "320kbps", label: "High", hint: "320 kbps · best fidelity" },
];

const LANGUAGES = [
  { value: "hindi,english", label: "Hindi + English" },
  { value: "punjabi,hindi", label: "Punjabi + Hindi" },
  { value: "tamil,hindi", label: "Tamil + Hindi" },
  { value: "telugu,hindi", label: "Telugu + Hindi" },
  { value: "english", label: "English only" },
  { value: "marathi,hindi", label: "Marathi + Hindi" },
  { value: "bengali,hindi", label: "Bengali + Hindi" },
];

function Toggle({
  checked,
  onChange,
  label,
  hint,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint: string;
  id: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-sm font-medium text-ink">
          {label}
        </label>
        <p className="mt-0.5 text-xs text-muted">{hint}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${
          checked ? "bg-accent" : "bg-line-strong"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-panel transition-transform duration-150 ${
            checked ? "translate-x-[1.375rem]" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export function Settings() {
  const navigate = useNavigate();
  const {
    user,
    isGuest,
    settings,
    updateSettings,
    logout,
    theme,
    setTheme,
    history,
    clearHistory,
    playlists,
    likedTracks,
  } = usePlayer();
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const patch = async (key: keyof UserSettings, value: UserSettings[keyof UserSettings]) => {
    setSaving(key);
    setError(null);
    setSaved(null);
    try {
      await updateSettings({ [key]: value });
      setSaved(key);
      window.setTimeout(() => setSaved((s) => (s === key ? null : s)), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that setting");
    } finally {
      setSaving(null);
    }
  };

  const signOut = async () => {
    await logout();
    navigate("/");
  };

  const savedTick = (key: string) =>
    saved === key ? (
      <span className="inline-flex items-center gap-1 text-2xs font-semibold text-ok">
        <Check className="h-3 w-3" /> Saved
      </span>
    ) : null;

  return (
    <Page className="max-w-3xl">
      <header className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Settings</h1>
        <p className="mt-2 text-sm text-muted">
          Playback, recommendations and account preferences. Changes save immediately.
        </p>
      </header>

      {error && (
        <p role="alert" className="mb-5 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {/* Account */}
      <section className="panel p-5" aria-labelledby="settings-account">
        <h2 id="settings-account" className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
          <UserRound className="h-4 w-4 text-accent" /> Account
        </h2>
        {user ? (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">{user.name}</p>
              <p className="text-xs text-muted">{user.email} · {user.plan}</p>
              <p className="mt-1 text-2xs font-semibold text-faint">
                {likedTracks.length} liked · {playlists.length} playlists · {history.length} history entries synced
              </p>
            </div>
            <button type="button" className="btn-secondary shrink-0" onClick={() => void signOut()}>
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-ink">Guest Listener</p>
              <p className="mt-0.5 max-w-prose text-xs text-muted">
                {isGuest ? "Saved in this browser." : "Sign in to sync your library."}
              </p>
            </div>
            <Link to="/login" className="btn-primary shrink-0">
              <LogIn className="h-3.5 w-3.5" /> Sign in
            </Link>
          </div>
        )}
      </section>

      {/* Playback */}
      <section className="panel mt-4 p-5" aria-labelledby="settings-playback">
        <h2 id="settings-playback" className="flex items-center justify-between text-lg font-bold tracking-tight text-ink">
          Playback
          {savedTick("audioQuality")}
        </h2>

        <fieldset className="mt-4">
          <legend className="eyebrow mb-2">Streaming quality</legend>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Streaming quality">
            {QUALITIES.map((q) => {
              const active = settings.audioQuality === q.value;
              return (
                <button
                  key={q.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={saving === "audioQuality"}
                  onClick={() => void patch("audioQuality", q.value)}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active ? "border-accent bg-accent-soft" : "border-line bg-bg hover:border-line-strong"
                  }`}
                >
                  <span className={`block text-sm font-semibold ${active ? "text-accent-ink" : "text-ink"}`}>
                    {q.label}
                  </span>
                  <span className="block text-xs text-muted">{q.hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-4 border-t border-line">
          <div className="py-3">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="crossfade" className="text-sm font-medium text-ink">
                Crossfade
              </label>
              <span className="mono-data flex items-center gap-2 text-xs text-muted">
                {settings.crossfadeSeconds}s {savedTick("crossfadeSeconds")}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Fades the outgoing track out and the next one in. 0 turns it off.
            </p>
            <input
              id="crossfade"
              type="range"
              min={0}
              max={12}
              step={1}
              value={settings.crossfadeSeconds}
              onChange={(e) => void patch("crossfadeSeconds", Number(e.target.value))}
              className="mt-2.5 h-1 w-full cursor-pointer accent-accent"
            />
          </div>
          <div className="border-t border-line">
            <Toggle
              id="normalize"
              label="Normalize volume"
              hint="Even out loud and quiet tracks so levels stay comfortable."
              checked={settings.normalizeVolume}
              onChange={(v) => void patch("normalizeVolume", v)}
            />
          </div>
        </div>
      </section>

      {/* Recommendations & privacy */}
      <section className="panel mt-4 p-5" aria-labelledby="settings-taste">
        <h2 id="settings-taste" className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
          <Shield className="h-4 w-4 text-accent" /> Recommendations & privacy
        </h2>
        <div className="mt-2 border-t border-line">
          <div className="border-b border-line py-3">
            <label htmlFor="language" className="block text-sm font-medium text-ink">
              Music languages
            </label>
            <p className="mt-0.5 text-xs text-muted">
              Used for Fresh-in mixes and trending tracks. Your play history refines this automatically.
            </p>
            <select
              id="language"
              value={settings.language}
              onChange={(e) => void patch("language", e.target.value)}
              className="select mt-2.5 max-w-xs"
            >
              {!LANGUAGES.some((l) => l.value === settings.language) && (
                <option value={settings.language}>{settings.language}</option>
              )}
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <Toggle
            id="private-session"
            label="Private session"
            hint="New plays are not written to history and do not change your recommendations."
            checked={settings.privateSession}
            onChange={(v) => void patch("privateSession", v)}
          />
        </div>
      </section>

      {/* Appearance */}
      <section className="panel mt-4 p-5" aria-labelledby="settings-appearance">
        <h2 id="settings-appearance" className="text-lg font-bold tracking-tight text-ink">
          Appearance
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Theme">
          {(["light", "dark"] as const).map((mode) => {
            const active = theme === mode;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(mode)}
                className={`flex min-h-[2.75rem] items-center justify-center gap-2 rounded-lg border text-sm font-bold transition-colors ${
                  active ? "border-accent bg-accent-soft text-accent-ink" : "border-line bg-bg text-muted hover:border-line-strong hover:text-ink"
                }`}
              >
                {mode === "light" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {mode === "light" ? "Light" : "Dark"}
              </button>
            );
          })}
        </div>
      </section>

      {/* Data */}
      <section className="panel mt-4 p-5" aria-labelledby="settings-data">
        <h2 id="settings-data" className="text-lg font-bold tracking-tight text-ink">
          Listening data
        </h2>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            {history.length} history entries are used to build Daily Mixes. Clearing them resets the
            recency signal but keeps your likes and playlists.
          </p>
          {history.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  void clearHistory().then(() => setConfirmClear(false));
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> {confirmClear ? "Tap again to clear" : "Clear history"}
              </button>
              {confirmClear && (
                <button type="button" className="btn-ghost" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {saving && (
        <p className="mt-4 flex items-center gap-2 text-2xs font-semibold text-faint">
          <Spinner className="h-3 w-3" /> Saving…
        </p>
      )}
    </Page>
  );
}
