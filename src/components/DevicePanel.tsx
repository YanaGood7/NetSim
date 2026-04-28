import { Monitor, Waypoints, Router, Cpu } from "lucide-react";
import { DeviceType } from "@/types/network";
import { useI18n } from "@/hooks/useI18n";

interface DevicePanelProps {
  onDragStart: (type: DeviceType) => void;
}

const deviceTypes: {
  type: DeviceType;
  labelKey: string;
  descKey: string;
  icon: React.ReactNode;
  color: string;
  glow: string;
  border: string;
  bg: string;
  layer: string;
}[] = [
  {
    type: "pc",
    labelKey: "device.pc",
    descKey: "device.pc_desc",
    icon: <Monitor className="w-5 h-5" />,
    color: "text-neon-cyan",
    glow: "icon-glow-cyan",
    border: "border-neon-cyan/25 hover:border-neon-cyan/60",
    bg: "bg-neon-cyan/8 hover:bg-neon-cyan/12",
    layer: "L3",
  },
  {
    type: "switch",
    labelKey: "device.switch",
    descKey: "device.switch_desc",
    icon: <Waypoints className="w-5 h-5" />,
    color: "text-neon-green",
    glow: "icon-glow-green",
    border: "border-neon-green/25 hover:border-neon-green/60",
    bg: "bg-neon-green/8 hover:bg-neon-green/12",
    layer: "L2",
  },
  {
    type: "router",
    labelKey: "device.router",
    descKey: "device.router_desc",
    icon: <Router className="w-5 h-5" />,
    color: "text-neon-orange",
    glow: "icon-glow-orange",
    border: "border-neon-orange/25 hover:border-neon-orange/60",
    bg: "bg-neon-orange/8 hover:bg-neon-orange/12",
    layer: "L3",
  },
];

export default function DevicePanel({ onDragStart }: DevicePanelProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-2 px-4">
      <h3 className="text-[10px] font-display font-semibold uppercase tracking-[0.2em] text-primary neon-text mb-2">
        {t("panel.devices")}
      </h3>
      {deviceTypes.map(({ type, labelKey, descKey, icon, color, glow, border, bg, layer }) => (
        <div
          key={type}
          draggable
          onDragStart={() => onDragStart(type)}
          className={`group relative flex items-center gap-3 p-3 rounded-2xl border cursor-grab active:cursor-grabbing transition-all duration-200 select-none overflow-hidden ${border} ${bg}`}
          style={{ backdropFilter: "blur(4px)" }}
        >
          <div
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
            style={{
              background:
                type === "pc"
                  ? "linear-gradient(135deg, hsl(var(--neon-cyan) / 0.04), transparent)"
                  : type === "switch"
                  ? "linear-gradient(135deg, hsl(var(--neon-green) / 0.04), transparent)"
                  : "linear-gradient(135deg, hsl(var(--neon-orange) / 0.04), transparent)",
            }}
          />

          <div
            className={`relative flex-shrink-0 p-2 rounded-xl border ${
              type === "pc"
                ? "bg-neon-cyan/10 border-neon-cyan/20"
                : type === "switch"
                ? "bg-neon-green/10 border-neon-green/20"
                : "bg-neon-orange/10 border-neon-orange/20"
            } ${color} ${glow}`}
          >
            {icon}
            <div
              className={`absolute -top-0.5 -right-0.5 text-[7px] font-mono font-bold px-0.5 rounded-sm ${
                type === "pc"
                  ? "bg-neon-cyan/20 text-neon-cyan"
                  : type === "switch"
                  ? "bg-neon-green/20 text-neon-green"
                  : "bg-neon-orange/20 text-neon-orange"
              }`}
            >
              {layer}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold font-display ${color}`}>{t(labelKey)}</p>
            <p className="text-[10px] text-muted-foreground/70 leading-tight mt-0.5">
              {t(descKey)}
            </p>
          </div>

          <div
            className={`text-[9px] font-mono opacity-0 group-hover:opacity-60 transition-opacity ${color}`}
          >
            ⠿
          </div>
        </div>
      ))}
      <p className="text-[10px] text-muted-foreground/50 mt-2 leading-relaxed">
        {t("panel.drag_hint")}
      </p>
    </div>
  );
}
