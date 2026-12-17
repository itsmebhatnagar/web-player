import { useState } from "react";
import type { CoverTone } from "../types";

// Precision Console cover art: dark neutral base, one accent family per tone.
const palettes: Record<CoverTone, [string, string]> = {
  violet: ["#4F5D8A", "#8FA0C9"],
  magenta: ["#C2415B", "#E88CA2"],
  cyan: ["#2C7A9E", "#6BC1DE"],
  amber: ["#B7791F", "#E5B054"],
  lime: ["#4F7D3A", "#93C46E"],
  blue: ["#1F6FEB", "#6FA8FF"],
  rose: ["#A83A4E", "#E5879B"],
  teal: ["#0F9D8A", "#57C9B6"],
};

function blob(variant: number) {
  const v = Math.abs(variant) % 8;
  const maps = [
    { a: "18% 22%", b: "72% 18%" },
    { a: "70% 28%", b: "22% 64%" },
    { a: "30% 70%", b: "78% 42%" },
    { a: "62% 16%", b: "18% 36%" },
    { a: "24% 24%", b: "80% 30%" },
    { a: "76% 70%", b: "28% 18%" },
    { a: "50% 20%", b: "20% 70%" },
    { a: "16% 48%", b: "70% 16%" },
  ];
  return maps[v];
}

export function CoverArt({
  tone = "blue",
  variant = 0,
  imageUrl,
  alt = "",
  className = "",
  rounded = "rounded-lg",
}: {
  tone?: CoverTone;
  variant?: number;
  imageUrl?: string;
  alt?: string;
  className?: string;
  rounded?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [c1, c2] = palettes[tone];
  const b = blob(variant);
  const showImage = Boolean(imageUrl) && !imgFailed;
  const src = imageUrl && /^https?:\/\//.test(imageUrl)
    ? `/api/image?url=${encodeURIComponent(imageUrl)}`
    : imageUrl;

  const positioning = className?.split(/\s+/).includes("absolute") ? "absolute" : "relative";

  return (
    <div className={`${positioning} overflow-hidden bg-[#10161e] ${rounded} ${className}`}>
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(150deg, ${c1} 0%, #10161e 82%)` }}
        aria-hidden
      />
      <div
        className="absolute h-[62%] w-[62%] rounded-full blur-2xl opacity-50"
        style={{ background: c2, left: b.a.split(" ")[0], top: b.a.split(" ")[1] }}
        aria-hidden
      />
      <div
        className="absolute h-[42%] w-[42%] rounded-full blur-xl opacity-30"
        style={{ background: c2, left: b.b.split(" ")[0], top: b.b.split(" ")[1] }}
        aria-hidden
      />
      {/* Fine mono grid — the console signature. */}
      <div
        className="absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            "linear-gradient(rgb(255 255 255 / 0.35) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.35) 1px, transparent 1px)",
          backgroundSize: "14px 14px",
        }}
        aria-hidden
      />
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="relative z-10 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 z-10 flex items-center justify-center" aria-hidden>
          {/* Waveform mark */}
          <svg width="44%" height="30%" viewBox="0 0 60 24" fill="none">
            {[4, 10, 16, 22, 28, 34, 40, 46, 52].map((x, i) => {
              const h = [8, 14, 20, 24, 18, 22, 12, 16, 6][i];
              return (
                <rect
                  key={x}
                  x={x}
                  y={12 - h / 2}
                  width="3.4"
                  height={h}
                  rx="1.7"
                  fill="rgb(255 255 255 / 0.72)"
                />
              );
            })}
          </svg>
        </div>
      )}
      {!showImage && alt ? (
        <span className="sr-only">{alt}</span>
      ) : null}
    </div>
  );
}
