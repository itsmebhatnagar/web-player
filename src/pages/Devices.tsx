import { Laptop, MonitorSmartphone, Plus, Smartphone, Speaker, Volume2 } from "lucide-react";
import { FormEvent, useState } from "react";
import { Page } from "../components/Page";
import { ErrorState, Spinner } from "../components/States";
import { usePlayer } from "../context/PlayerContext";
import type { DeviceInfo } from "../types";

const ICONS: Record<DeviceInfo["kind"], typeof Laptop> = {
  Computer: Laptop,
  Phone: Smartphone,
  Speaker: Speaker,
};

export function Devices() {
  const { devices, setActiveDevice, addDevice } = usePlayer();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<DeviceInfo["kind"]>("Speaker");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const connect = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await setActiveDevice(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not switch device");
    } finally {
      setBusy(null);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Give the device a name, like “Kitchen speaker”");
      return;
    }
    setError(null);
    try {
      await addDevice({ name: name.trim(), kind });
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add device");
    }
  };

  return (
    <Page className="max-w-3xl">
      <header className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Devices</h1>
        <p className="mt-2 text-sm text-muted">
          Pick the device that should own playback. Web playback streams in this tab; other entries
          are registered for hand-off.
        </p>
      </header>

      {error && <div className="mb-4"><ErrorState message={error} /></div>}

      <ul className="space-y-2">
        {devices.map((device) => {
          const Icon = ICONS[device.kind] ?? MonitorSmartphone;
          return (
            <li
              key={device.id}
              className={`flex items-center gap-3 rounded-lg border bg-surface p-4 ${
                device.active ? "border-accent shadow-panel" : "border-line"
              }`}
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${device.active ? "bg-accent-soft text-accent-ink" : "bg-raised text-muted"}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold leading-snug text-ink">{device.name}</p>
                <p className="text-2xs font-bold uppercase tracking-[0.1em] text-faint">
                  {device.kind}
                  {device.active ? " · active now" : ""}
                </p>
              </div>
              {device.active ? (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-accent-soft px-2.5 py-1 text-2xs font-bold uppercase tracking-[0.08em] text-accent-ink">
                  <Volume2 className="h-3 w-3" /> Playing here
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-secondary px-3 text-2xs"
                  disabled={busy === device.id}
                  onClick={() => void connect(device.id)}
                >
                  {busy === device.id ? <Spinner /> : "Connect"}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <section className="panel mt-8 p-5" aria-labelledby="add-device-title">
        <h2 id="add-device-title" className="text-lg font-bold tracking-tight text-ink">
          Register another device
        </h2>
        <p className="mt-1 text-sm text-muted">
          Add a speaker, phone or computer you want to see in the device list.
        </p>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end" noValidate>
          <div className="flex-1">
            <label htmlFor="device-name" className="eyebrow mb-1.5 block">
              Device name
            </label>
            <input
              id="device-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Living room speaker"
              className="input"
              maxLength={60}
            />
          </div>
          <div className="sm:w-40">
            <label htmlFor="device-kind" className="eyebrow mb-1.5 block">
              Type
            </label>
            <select
              id="device-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as DeviceInfo["kind"])}
              className="select"
            >
              <option value="Speaker">Speaker</option>
              <option value="Phone">Phone</option>
              <option value="Computer">Computer</option>
            </select>
          </div>
          <button type="submit" className="btn-primary sm:mb-0">
            <Plus className="h-3.5 w-3.5" /> Add device
          </button>
        </form>
      </section>
    </Page>
  );
}
