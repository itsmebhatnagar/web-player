import { useState } from "react";
import type { CoverTone } from "../types";

const palettes: Record<CoverTone, [string, string, string]> = {
  violet: ["#4c1d95", "#7c3aed", "#22d3ee"],
  magenta: ["#9d174d", "#db2777", "#a855f7"],
  cyan: ["#0e7490", "#22d3ee", "#818cf8"],
  amber: ["#9a3412", "#f59e0b", "#fb7185"],
  lime: ["#3f6212", "#84cc16", "#2dd4bf"],
  blue: ["#1e3a8a", "#3b82f6", "#c084fc"],
  rose: ["#9f1239", "#fb7185", "#f59e0b"],
  teal: ["#134e4a", "#14b8a6", "#818cf8"],
};

function blob(variant: number) {
  const v = Math.abs(variant) % 8;
  const maps = [
    { a: "18% 22%", b: "72% 18%", c: "58% 78%" },
    { a: "70% 28%", b: "22% 64%", c: "80% 76%" },
    { a: "30% 70%", b: "78% 42%", c: "42% 18%" },
    { a: "62% 16%", b: "18% 36%", c: "74% 68%" },
    { a: "24% 24%", b: "80% 30%", c: "48% 82%" },
    { a: "76% 70%", b: "28% 18%", c: "18% 78%" },
    { a: "50% 20%", b: "20% 70%", c: "78% 64%" },
    { a: "16% 48%", b: "70% 16%", c: "64% 80%" },
  ];
  return maps[v];
}

export function CoverArt({
  tone = "violet",
  variant = 0,
  imageUrl,
  alt = "",
  className = "",
  rounded = "rounded-xl",
}: {
  tone?: CoverTone;
  variant?: number;
  imageUrl?: string;
  alt?: string;
  className?: string;
  rounded?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [c1, c2, c3] = palettes[tone];
  const b = blob(variant);
  const showImage = Boolean(imageUrl) && !imgFailed;

  return (
    <div className={`relative overflow-hidden ${rounded} ${className}`}>
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(145deg, ${c1}, #0b0b0d 70%)` }}
      />
      <div
        className="absolute h-[70%] w-[70%] rounded-full blur-2xl opacity-90"
        style={{ background: c2, left: b.a.split(" ")[0], top: b.a.split(" ")[1] }}
      />
      <div
        className="absolute h-[55%] w-[55%] rounded-full blur-2xl opacity-80"
        style={{ background: c3, left: b.b.split(" ")[0], top: b.b.split(" ")[1] }}
      />
      <div
        className="absolute h-[40%] w-[40%] rounded-full blur-xl opacity-70"
        style={{ background: "#ffffff", left: b.c.split(" ")[0], top: b.c.split(" ")[1], mixBlendMode: "overlay" }}
      />
      <div className="cover-noise absolute inset-0 opacity-40" />
      {showImage && (
        <img
          src={imageUrl}
          alt={alt}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="relative z-10 h-full w-full object-cover"
        />
      )}
    </div>
  );
}
