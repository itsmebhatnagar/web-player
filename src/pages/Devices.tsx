import { Laptop, Plus, Smartphone, Speaker } from "lucide-react";
import { FormEvent, useState } from "react";
import { Page } from "../components/Page";
import { usePlayer } from "../context/PlayerContext";
import type { DeviceInfo } from "../types";

const icons = {
  Computer: Laptop,
  Speaker,
  Phone: Smartphone,
};

export function Devices() {
  const { devices, setActiveDevice, addDevice } = usePlayer();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<DeviceInfo["kind"]>("Speaker");

  const onAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addDevice({ name: name.trim(), kind });
    setName("");
  };

  return (
    <Page className="max-w-xl">
      <h1 className="text-3xl font-extrabold">Connect a device</h1>
      <p className="mt-1 text-sm text-zinc-500">Select or register a playback device for your session.</p>
      <div className="mt-6 space-y-2">
        {devices.map((d) => {
          const Icon = icons[d.kind] ?? Speaker;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => void setActiveDevice(d.id)}
              className={`flex w-full items-center gap-3 rounded-2xl px-4 py-4 text-left transition ${
                d.active ? "bg-white/10 ring-1 ring-pulse-500/40" : "bg-ink-800 hover:bg-ink-700"
              }`}
            >
              <Icon className={`h-5 w-5 ${d.active ? "text-pulse-400" : "text-zinc-400"}`} />
              <div>
                <div className="text-sm font-semibold">{d.name}</div>
                <div className="text-xs text-zinc-500">{d.active ? "Active device" : d.kind}</div>
              </div>
            </button>
          );
        })}
      </div>

      <form onSubmit={onAdd} className="mt-8 rounded-2xl bg-ink-800/70 p-4">
        <h2 className="text-sm font-semibold">Add a device</h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Living room speaker"
            className="flex-1 rounded-xl bg-ink-900 px-3 py-2 text-sm outline-none ring-1 ring-white/10 focus:ring-pulse-500"
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as DeviceInfo["kind"])}
            className="rounded-xl bg-ink-900 px-3 py-2 text-sm outline-none ring-1 ring-white/10"
          >
            <option value="Speaker">Speaker</option>
            <option value="Computer">Computer</option>
            <option value="Phone">Phone</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-pulse-500 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </form>
    </Page>
  );
}
