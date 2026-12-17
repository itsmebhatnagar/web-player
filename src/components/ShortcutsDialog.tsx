import { X } from "lucide-react";
import { useEffect, useRef } from "react";

const groups: { title: string; items: [string, string][] }[] = [
  {
    title: "Transport",
    items: [
      ["Space", "Play / pause"],
      ["N", "Next track"],
      ["P", "Previous track"],
      ["← / →", "Seek 5 seconds (Shift: 15)"],
      ["S", "Toggle shuffle"],
      ["R", "Cycle repeat mode"],
    ],
  },
  {
    title: "Sound & library",
    items: [
      ["M", "Mute / unmute"],
      ["↑ / ↓", "Volume up / down"],
      ["L", "Like the current track"],
      ["/ or Ctrl K", "Jump to search"],
      ["?", "Open or close this panel"],
    ],
  },
];

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="page-enter w-full max-w-lg rounded-xl border border-line bg-surface p-5 shadow-float"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="shortcuts-title" className="text-xl font-bold tracking-tight text-ink">
              Keyboard shortcuts
            </h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className="icon-btn" aria-label="Close shortcuts">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {groups.map((group) => (
            <section key={group.title}>
              <h3 className="eyebrow mb-2">{group.title}</h3>
              <dl className="space-y-2">
                {group.items.map(([keys, label]) => (
                  <div key={keys} className="flex items-center justify-between gap-3 text-sm">
                    <dt className="text-muted">{label}</dt>
                    <dd className="shrink-0">
                      <kbd className="kbd">{keys}</kbd>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
