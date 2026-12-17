import { Link, useNavigate } from "react-router-dom";
import { Page } from "../components/Page";
import { usePlayer } from "../context/PlayerContext";
import type { AudioQuality } from "../types";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-ink-800/80 p-5">
      <h2 className="mb-2 text-sm font-semibold text-zinc-300">{title}</h2>
      {children}
    </section>
  );
}

export function Settings() {
  const { user, settings, updateSettings, logout } = usePlayer();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <Page className="max-w-2xl">
      <h1 className="text-3xl font-extrabold">Settings</h1>
      <div className="mt-6 space-y-4">
        <Card title="Account">
          <div className="flex items-center justify-between border-b border-white/5 py-3">
            <span className="text-sm">Profile</span>
            <span className="text-sm text-zinc-400">{user?.name || "Guest listener"}</span>
          </div>
          <div className="flex items-center justify-between border-b border-white/5 py-3">
            <span className="text-sm">Email</span>
            <span className="text-sm text-zinc-400">{user?.email || "Not signed in"}</span>
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-sm">Plan</span>
            <span className="text-sm text-zinc-400">{user?.plan || "JioSaavn Public Stream"}</span>
          </div>
        </Card>

        <Card title="Playback">
          <div className="flex items-center justify-between border-b border-white/5 py-3">
            <span className="text-sm">Audio quality</span>
            <select
              value={settings.audioQuality}
              onChange={(e) => void updateSettings({ audioQuality: e.target.value as AudioQuality })}
              className="rounded-lg bg-ink-900 px-2.5 py-1 text-sm text-zinc-200 outline-none"
            >
              <option value="320kbps">320 kbps (Very high)</option>
              <option value="160kbps">160 kbps (High)</option>
              <option value="96kbps">96 kbps (Standard)</option>
            </select>
          </div>
          <div className="flex items-center justify-between border-b border-white/5 py-3">
            <span className="text-sm">Normalize volume</span>
            <input
              type="checkbox"
              checked={settings.normalizeVolume}
              onChange={(e) => void updateSettings({ normalizeVolume: e.target.checked })}
              className="h-4 w-4 accent-pulse-500"
            />
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-sm">Music language</span>
            <select
              value={settings.language}
              onChange={(e) => void updateSettings({ language: e.target.value })}
              className="rounded-lg bg-ink-900 px-2.5 py-1 text-sm text-zinc-200 outline-none"
            >
              <option value="hindi,english">Hindi & English</option>
              <option value="hindi">Hindi</option>
              <option value="english">English</option>
              <option value="punjabi">Punjabi</option>
              <option value="tamil">Tamil</option>
              <option value="telugu">Telugu</option>
            </select>
          </div>
        </Card>

        <Card title="Privacy">
          <div className="flex items-center justify-between border-b border-white/5 py-3">
            <span className="text-sm">Private session (pause history)</span>
            <input
              type="checkbox"
              checked={settings.privateSession}
              onChange={(e) => void updateSettings({ privateSession: e.target.checked })}
              className="h-4 w-4 accent-pulse-500"
            />
          </div>
          <Link to="/history" className="block py-3 text-sm text-pulse-400 hover:underline">
            Listening history
          </Link>
        </Card>

        <Card title="Account actions">
          {user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="block py-2 text-sm text-zinc-400 hover:text-white"
            >
              Sign out
            </button>
          ) : (
            <Link to="/login" className="block py-2 text-sm text-pulse-400 hover:underline">
              Sign in
            </Link>
          )}
        </Card>
      </div>
    </Page>
  );
}
