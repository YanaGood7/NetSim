import { useRef, useState, useCallback, useEffect } from "react";
import { Monitor, Waypoints, Router, Smartphone, Server, Laptop, X } from "lucide-react";
import { NetworkDevice, Cable, PacketAnimation } from "@/types/network";
import { useI18n } from "@/hooks/useI18n";

interface NetworkCanvasProps {
  devices: NetworkDevice[];
  cables: Cable[];
  packets: PacketAnimation[];
  selectedDevice: string | null;
  connectingFrom: string | null;
  pingMode: "idle" | "select-source" | "select-dest";
  pingSource: string | null;
  onDropDevice: (x: number, y: number) => void;
  onMoveDevice: (id: string, x: number, y: number) => void;
  onSelectDevice: (id: string | null) => void;
  onConnectTo: (id: string) => void;
  onPingDeviceClick: (id: string) => void;
  onDeviceClick?: (id: string) => void;
  onDeleteCable?: (id: string) => void;
  isSimulating?: boolean;
}

const DEVICE_SIZE = 64;

function DeviceIcon({ type, name }: { type: string; name?: string }) {
  const isSwitch = type === "switch";
  const isRouter = type === "router";
  const glowClass = isSwitch ? "icon-glow-green" : isRouter ? "icon-glow-orange" : "icon-glow-cyan";

  if (name) {
    const lowerName = name.toLowerCase();
    if (lowerName.includes("phone") || lowerName.includes("mobile")) return <Smartphone className={`w-6 h-6 ${glowClass}`} />;
    if (lowerName.includes("server")) return <Server className={`w-6 h-6 ${glowClass}`} />;
    if (lowerName.includes("laptop")) return <Laptop className={`w-6 h-6 ${glowClass}`} />;
  }

  if (type === "pc") return <Monitor className={`w-6 h-6 ${glowClass}`} />;
  if (type === "switch") return <Waypoints className={`w-6 h-6 ${glowClass}`} />;
  return <Router className={`w-6 h-6 ${glowClass}`} />;
}

function getDeviceStyles(type: string) {
  if (type === "pc")
    return {
      border: "border-neon-cyan/40",
      bg: "bg-neon-cyan/10",
      text: "text-neon-cyan",
      selectedGlow: "shadow-[0_0_22px_hsl(var(--neon-cyan)/0.35),0_0_4px_hsl(var(--neon-cyan)/0.5)]",
      color: "hsl(var(--neon-cyan))",
    };
  if (type === "switch")
    return {
      border: "border-neon-green/40",
      bg: "bg-neon-green/10",
      text: "text-neon-green",
      selectedGlow: "shadow-[0_0_22px_hsl(var(--neon-green)/0.35),0_0_4px_hsl(var(--neon-green)/0.5)]",
      color: "hsl(var(--neon-green))",
    };
  return {
    border: "border-neon-orange/40",
    bg: "bg-neon-orange/10",
    text: "text-neon-orange",
    selectedGlow: "shadow-[0_0_22px_hsl(var(--neon-orange)/0.35),0_0_4px_hsl(var(--neon-orange)/0.5)]",
    color: "hsl(var(--neon-orange))",
  };
}

function cableLength(from: NetworkDevice, to: NetworkDevice) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export default function NetworkCanvas({
  devices,
  cables,
  packets,
  selectedDevice,
  connectingFrom,
  pingMode,
  pingSource,
  onDropDevice,
  onMoveDevice,
  onSelectDevice,
  onConnectTo,
  onPingDeviceClick,
  onDeviceClick,
  onDeleteCable,
  isSimulating,
}: NetworkCanvasProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [glitchIds, setGlitchIds] = useState<Set<string>>(new Set());
  const [hoveredCableId, setHoveredCableId] = useState<string | null>(null);
  const [lockFeedbackId, setLockFeedbackId] = useState<string | null>(null);

  const isPingMode = pingMode !== "idle";

  const triggerGlitch = useCallback((id: string) => {
    setGlitchIds((prev) => new Set([...prev, id]));
    setTimeout(() => {
      setGlitchIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 400);
  }, []);

  const handleCanvasDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left - DEVICE_SIZE / 2;
      const y = e.clientY - rect.top - DEVICE_SIZE / 2;
      onDropDevice(x, y);
    },
    [onDropDevice]
  );

  const handleMouseDown = (e: React.MouseEvent, device: NetworkDevice) => {
    e.stopPropagation();
    e.preventDefault();

    // Ping mode: clicks select source/dest, not drag
    if (isPingMode) {
      onPingDeviceClick(device.id);
      return;
    }

    if (connectingFrom) {
      onConnectTo(device.id);
      return;
    }

    if (isSimulating) {
      setLockFeedbackId(device.id);
      setTimeout(() => setLockFeedbackId(null), 2000);
      onSelectDevice(device.id);
      onDeviceClick?.(device.id);
      return;
    }

    draggingRef.current = {
      id: device.id,
      offsetX: e.clientX - device.x,
      offsetY: e.clientY - device.y,
    };
    setDraggingId(device.id);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      e.preventDefault();
      const { id, offsetX, offsetY } = draggingRef.current;
      onMoveDevice(id, e.clientX - offsetX, e.clientY - offsetY);
    };

    const handleMouseUp = () => {
      if (draggingRef.current) {
        onSelectDevice(draggingRef.current.id);
        onDeviceClick?.(draggingRef.current.id);
        draggingRef.current = null;
        setDraggingId(null);
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [onMoveDevice, onSelectDevice, onDeviceClick]);

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current) {
      onSelectDevice(null);
    }
  };

  const getPacketPos = (p: PacketAnimation) => {
    const from = devices.find((d) => d.id === p.fromId);
    const to = devices.find((d) => d.id === p.toId);
    if (!from || !to) return null;
    return {
      x: from.x + DEVICE_SIZE / 2 + (to.x - from.x) * p.progress,
      y: from.y + DEVICE_SIZE / 2 + (to.y - from.y) * p.progress,
    };
  };

  // Determine ping-mode status label
  const pingStatusLabel =
    pingMode === "select-source"
      ? "PING › Click a source device"
      : pingMode === "select-dest"
      ? "PING › Click a destination device"
      : null;

  return (
    <div
      ref={canvasRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{ background: "hsl(var(--canvas-bg) / 0.85)" }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleCanvasDrop}
      onClick={handleCanvasClick}
    >
      <div className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: "radial-gradient(circle, hsl(var(--canvas-grid) / 0.5) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="absolute top-0 left-0 w-8 h-8 pointer-events-none z-10" style={{ borderTop: "1px solid hsl(var(--neon-cyan) / 0.4)", borderLeft: "1px solid hsl(var(--neon-cyan) / 0.4)" }} />
      <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none z-10" style={{ borderTop: "1px solid hsl(var(--neon-cyan) / 0.4)", borderRight: "1px solid hsl(var(--neon-cyan) / 0.4)" }} />
      <div className="absolute bottom-0 left-0 w-8 h-8 pointer-events-none z-10" style={{ borderBottom: "1px solid hsl(var(--neon-cyan) / 0.4)", borderLeft: "1px solid hsl(var(--neon-cyan) / 0.4)" }} />
      <div className="absolute bottom-0 right-0 w-8 h-8 pointer-events-none z-10" style={{ borderBottom: "1px solid hsl(var(--neon-cyan) / 0.4)", borderRight: "1px solid hsl(var(--neon-cyan) / 0.4)" }} />

      <div className="absolute top-0 left-1/4 w-96 h-96 bg-neon-cyan/3 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-neon-purple/3 rounded-full blur-[100px] pointer-events-none" />

      {/* Ping mode overlay — tinted screen */}
      {isPingMode && (
        <div
          className="absolute inset-0 z-10 pointer-events-none"
          style={{ background: "hsl(var(--neon-purple) / 0.04)", border: "1px solid hsl(var(--neon-purple) / 0.2)" }}
        />
      )}

      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
          <filter id="cable-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="packet-glow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {cables.map((cable) => {
          const from = devices.find((d) => d.id === cable.from);
          const to = devices.find((d) => d.id === cable.to);
          if (!from || !to) return null;
          const x1 = from.x + DEVICE_SIZE / 2;
          const y1 = from.y + DEVICE_SIZE / 2;
          const x2 = to.x + DEVICE_SIZE / 2;
          const y2 = to.y + DEVICE_SIZE / 2;
          const len = cableLength(from, to);
          const dashTotal = 12;

          // Highlight cables on the active ping path
          const isOnPingPath =
            packets.length > 0 &&
            packets.some(
              (p) =>
                (p.fromId === cable.from && p.toId === cable.to) ||
                (p.fromId === cable.to && p.toId === cable.from)
            );

          const isHovered = hoveredCableId === cable.id && !isPingMode && !connectingFrom && !isSimulating;

          return (
            <g
              key={cable.id}
              style={{ pointerEvents: "all" }}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredCableId(cable.id)}
              onMouseLeave={() => setHoveredCableId(null)}
            >
              <line
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="transparent"
                strokeWidth={24}
              />
              <line
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={isHovered ? "red" : "hsl(var(--cable))"}
                strokeWidth={isHovered ? 2 : 1.5}
                strokeOpacity={isHovered ? 0.8 : 0.35}
              />
              {isSimulating && (
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={isHovered ? "red" : isOnPingPath ? "hsl(var(--neon-purple))" : "hsl(var(--neon-cyan))"}
                  strokeWidth={isOnPingPath ? 2.5 : 1.5}
                  strokeDasharray={`${dashTotal / 3} ${(dashTotal * 2) / 3}`}
                  filter="url(#cable-glow)"
                  strokeOpacity={isOnPingPath ? 1 : 0.4}
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from={String(len)}
                    to="0"
                    dur="1.8s"
                    repeatCount="indefinite"
                  />
                </line>
              )}
              <line
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="white"
                strokeWidth={0.5}
                strokeDasharray={`${dashTotal / 6} ${(dashTotal * 5) / 6}`}
                strokeOpacity={0.25}
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from={String(len)}
                  to="0"
                  dur="1.2s"
                  repeatCount="indefinite"
                />
              </line>
            </g>
          );
        })}

        {packets.map((p) => {
          const pos = getPacketPos(p);
          if (!pos) return null;
          const isRequest = p.type === "request";
          const isDropped = p.status === "dropped";
          const glowFilter = isDropped ? undefined : "url(#packet-glow)";
          const color = isDropped ? "hsl(0, 100%, 65%)" : isRequest ? "hsl(var(--packet))" : "hsl(var(--neon-green))";
          
          return (
            <g key={p.id} filter={glowFilter}>
              {/* Outer glow ring */}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={11}
                fill="none"
                stroke={color}
                strokeWidth={isDropped ? 2 : 1}
                opacity={isDropped ? 0 : 0.4}
              >
                {isDropped ? (
                  <animate attributeName="r" from="11" to="35" dur="0.6s" fill="freeze" />
                ) : (
                  <animate attributeName="r" values="9;14;9" dur="0.6s" repeatCount="indefinite" />
                )}
                {isDropped ? (
                  <animate attributeName="opacity" from="0.9" to="0" dur="0.6s" fill="freeze" />
                ) : (
                  <animate attributeName="opacity" values="0.4;0.1;0.4" dur="0.6s" repeatCount="indefinite" />
                )}
              </circle>
              {/* Main packet circle */}
              <circle
                cx={pos.x}
                cy={pos.y}
                r={7}
                fill={color}
                opacity={isDropped ? 0 : 0.95}
              >
                {isDropped ? (
                  <animate attributeName="r" from="7" to="25" dur="0.6s" fill="freeze" />
                ) : (
                  <animate attributeName="r" values="5;9;5" dur="0.4s" repeatCount="indefinite" />
                )}
                {isDropped && <animate attributeName="opacity" from="0.95" to="0" dur="0.6s" fill="freeze" />}
              </circle>
              {/* Inner white dot */}
              <circle cx={pos.x} cy={pos.y} r={3} fill="white" opacity={isDropped ? 0 : 0.9}>
                {isDropped && <animate attributeName="opacity" from="0.9" to="0" dur="0.3s" fill="freeze" />}
              </circle>
            </g>
          );
        })}
      </svg>

      {/* Cable Delete Buttons */}
      {cables.map((cable) => {
        if (hoveredCableId !== cable.id || isPingMode || connectingFrom || isSimulating) return null;
        const from = devices.find((d) => d.id === cable.from);
        const to = devices.find((d) => d.id === cable.to);
        if (!from || !to) return null;

        const midX = from.x + DEVICE_SIZE / 2 + (to.x - from.x) / 2;
        const midY = from.y + DEVICE_SIZE / 2 + (to.y - from.y) / 2;

        return (
          <div
            key={`deletebtn-${cable.id}`}
            className="absolute z-30 pointer-events-auto"
            style={{ 
              left: midX, 
              top: midY, 
              transform: "translate(-50%, -50%)" 
            }}
            onMouseEnter={() => setHoveredCableId(cable.id)}
            onMouseLeave={() => setHoveredCableId(null)}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onDeleteCable) onDeleteCable(cable.id);
                setHoveredCableId(null);
              }}
              className="w-6 h-6 bg-red-500/90 hover:bg-red-500 border border-red-400 rounded-full flex items-center justify-center text-white transition-all shadow-[0_0_10px_rgba(239,68,68,0.5)]"
              title="Delete Cable"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}

      {/* Connecting mode banner */}
      {connectingFrom && !isPingMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-primary/20 text-primary text-xs font-display tracking-wider uppercase px-5 py-2 rounded-full neon-glow border border-primary/30 z-20 animate-pulse-neon">
          {t("canvas.connecting")}
        </div>
      )}

      {/* Ping mode banner */}
      {pingStatusLabel && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1">
          <div
            className="text-xs font-display tracking-wider uppercase px-5 py-2 rounded-full border animate-pulse-neon"
            style={{
              background: "hsl(var(--neon-purple) / 0.15)",
              color: "hsl(var(--neon-purple))",
              borderColor: "hsl(var(--neon-purple) / 0.4)",
              boxShadow: "0 0 16px hsl(var(--neon-purple) / 0.25)",
            }}
          >
            {pingStatusLabel}
          </div>
          {pingMode === "select-dest" && pingSource && (() => {
            const src = devices.find(d => d.id === pingSource);
            return src ? (
              <div
                className="text-[10px] font-mono px-3 py-0.5 rounded-full"
                style={{ background: "hsl(var(--neon-cyan)/0.12)", color: "hsl(var(--neon-cyan))", border: "1px solid hsl(var(--neon-cyan)/0.3)" }}
              >
                Source: {src.name} ({src.ipAddress || "no IP"})
              </div>
            ) : null;
          })()}
        </div>
      )}

      {devices.map((device) => {
        const styles = getDeviceStyles(device.type);
        const isSelected = selectedDevice === device.id;
        const isDragging = draggingId === device.id;
        const isGlitching = glitchIds.has(device.id);
        const isPingSourceDevice = pingSource === device.id;
        const isPingTarget = isPingMode && !isPingSourceDevice;

        // Determine ring/glow for ping mode
        const pingSourceStyle = isPingSourceDevice
          ? { boxShadow: "0 0 0 3px hsl(var(--neon-purple)), 0 0 24px hsl(var(--neon-purple) / 0.5)" }
          : {};

        return (
          <div
            key={device.id}
            className={`absolute flex flex-col items-center select-none group ${
              isDragging ? "cursor-grabbing z-20" : isPingMode ? "cursor-crosshair" : "cursor-grab"
            } ${isSelected && !isPingMode ? "z-10 scale-110" : "z-0 hover:scale-110 hover:z-30"} transition-transform duration-150`}
            style={{ left: device.x, top: device.y, width: DEVICE_SIZE }}
            onMouseDown={(e) => handleMouseDown(e, device)}
          >
            <div
              className={`flex items-center justify-center rounded-xl border-2 ${styles.border} ${styles.bg} ${styles.text} ${
                isSelected && !isPingMode ? styles.selectedGlow : ""
              } ${connectingFrom && !isPingMode ? "hover:ring-2 hover:ring-primary" : ""} ${
                isGlitching ? "glitch-active" : ""
              } ${isPingTarget ? "hover:ring-2" : ""}`}
              style={{
                width: DEVICE_SIZE,
                height: DEVICE_SIZE,
                transition: "box-shadow 0.2s ease, border-color 0.2s ease",
                ...(isSelected && !isPingMode
                  ? {
                      borderColor: styles.color,
                      boxShadow: `0 0 0 1px ${styles.color}40, 0 0 20px ${styles.color}30`,
                    }
                  : {}),
                ...(isPingTarget
                  ? { ["--tw-ring-color" as string]: "hsl(var(--neon-purple))" }
                  : {}),
                ...pingSourceStyle,
              }}
            >
              <DeviceIcon type={device.type} name={device.name} />
            </div>

            {/* Ping "TARGET" label shown in dest-select mode */}
            {pingMode === "select-dest" && !isPingSourceDevice && (
              <div
                className="absolute -top-5 left-1/2 -translate-x-1/2 text-[8px] font-mono uppercase tracking-widest pointer-events-none opacity-60"
                style={{ color: "hsl(var(--neon-purple))" }}
              >
                ▼ click
              </div>
            )}

            {/* Lock feedback text */}
            {lockFeedbackId === device.id && (
              <div
                className="absolute -top-7 left-1/2 -translate-x-1/2 text-[10px] whitespace-nowrap px-2 py-0.5 rounded shadow-lg pointer-events-none animate-in fade-in slide-in-from-bottom-1 z-50 text-white bg-red-500/90 border border-red-500/50"
              >
                {t("canvas.stop_to_move")}
              </div>
            )}

            {/* Ping SOURCE badge */}
            {isPingSourceDevice && (
              <div
                className="absolute -top-5 left-1/2 -translate-x-1/2 text-[8px] font-mono uppercase tracking-widest pointer-events-none font-bold"
                style={{ color: "hsl(var(--neon-purple))" }}
              >
                ● SRC
              </div>
            )}

            <div className="absolute bottom-full mb-3 opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none glass-strong border border-white/10 px-3 py-1.5 rounded-xl flex flex-col items-center shadow-lg"
              style={{ transform: "translateY(-2px)", minWidth: "80px" }}
            >
              <span className="text-[11px] font-bold text-foreground whitespace-nowrap">
                {device.name}
              </span>
              {device.ipAddress && (
                <span className="text-[9px] font-mono text-primary whitespace-nowrap mt-0.5">
                  {device.ipAddress}
                </span>
              )}
              <div className="absolute inset-0 rounded-xl pointer-events-none"
                style={{
                  background: `linear-gradient(135deg, ${styles.color}08, transparent)`,
                  border: `1px solid ${styles.color}20`,
                  borderRadius: "12px",
                }}
              />
            </div>
          </div>
        );
      })}

      {devices.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 mb-3 opacity-30">
              <Monitor className="w-8 h-8 text-neon-cyan" />
              <Waypoints className="w-8 h-8 text-neon-green" />
              <Router className="w-8 h-8 text-neon-orange" />
            </div>
            <p className="text-muted-foreground text-sm max-w-xs">{t("canvas.empty")}</p>
          </div>
        </div>
      )}
    </div>
  );
}
