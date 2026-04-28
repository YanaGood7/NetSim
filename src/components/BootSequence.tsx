import { useEffect, useState } from "react";

const LINES = [
  "NetSim Pro v3.1.0 boot sequence initiated",
  "Loading core network modules...",
  "Init canvas renderer........... OK",
  "Starting packet sim engine..... OK",
  "Mounting UI layer.............. OK",
  "Audio system online............ OK",
  "Ready.",
  "Starting NetSim...",
];

interface BootSequenceProps {
  onComplete: () => void;
}

export default function BootSequence({ onComplete }: BootSequenceProps) {
  const [visibleLines, setVisibleLines] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      if (i < LINES.length) {
        setVisibleLines((prev) => [...prev, LINES[i]]);
        i++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          setFadeOut(true);
          setTimeout(() => {
            setDone(true);
            onComplete();
          }, 600);
        }, 400);
      }
    }, 160);
    return () => clearInterval(interval);
  }, [onComplete]);

  if (done) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        background: "hsl(225, 25%, 4%)",
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 0.6s ease",
      }}
    >
      <div className="w-full max-w-lg px-8">
        <div className="mb-6 flex items-center gap-3">
          <div
            className="w-3 h-3 rounded-full bg-neon-cyan animate-pulse"
            style={{ boxShadow: "0 0 12px hsl(var(--neon-cyan))" }}
          />
          <span
            className="text-xs font-display tracking-[0.3em] uppercase text-neon-cyan"
            style={{ textShadow: "0 0 12px hsl(var(--neon-cyan) / 0.7)" }}
          >
            SYSTEM BOOT
          </span>
        </div>
        <div className="font-mono text-[11px] space-y-1">
          {visibleLines.map((line, i) => (
            <div
              key={i}
              className={
                i === visibleLines.length - 1
                  ? "text-neon-cyan"
                  : i === LINES.length - 1
                    ? "text-neon-green font-bold tracking-widest"
                    : "text-muted-foreground/70"
              }
              style={{
                animation: "fadeInLeft 0.2s ease forwards",
              }}
            >
              <span className="text-primary/40 mr-2">[{String(i).padStart(2, "0")}]</span>
              {line}
              {i === visibleLines.length - 1 && i < LINES.length - 1 && (
                <span className="inline-block w-1.5 h-3 ml-1 bg-neon-cyan align-middle animate-pulse" />
              )}
            </div>
          ))}
        </div>
        <div className="mt-8 h-px bg-gradient-to-r from-transparent via-neon-cyan/40 to-transparent" />
        <div
          className="mt-2 h-0.5 bg-neon-cyan/60"
          style={{
            width: `${(visibleLines.length / LINES.length) * 100}%`,
            transition: "width 0.15s ease",
            boxShadow: "0 0 8px hsl(var(--neon-cyan))",
          }}
        />
      </div>
    </div>
  );
}
