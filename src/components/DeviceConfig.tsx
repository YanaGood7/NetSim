import { useState } from "react";
import { NetworkDevice } from "@/types/network";
import { isValidIp, isValidSubnetMask } from "@/utils/networkUtils";
import { useI18n } from "@/hooks/useI18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trash2, Link, Send, Table2, Monitor, Waypoints, Router, Wifi, Shield, Smartphone, Server, Laptop, Check, X } from "lucide-react";

interface DeviceConfigProps {
  device: NetworkDevice;
  allDevices: NetworkDevice[];
  onUpdate: (id: string, updates: Partial<NetworkDevice>) => void;
  onDelete: (id: string) => void;
  onConnect: (id: string) => void;
  onPing: (fromId: string, toId: string) => void;
  onShowTable: (id: string) => void;
  isSimulating?: boolean;
  pingStatus?: "pinging" | "success" | "failed";
}

function DeviceTypeIcon({ type, name }: { type: string; name?: string }) {
  if (name) {
    const lowerName = name.toLowerCase();
    if (lowerName.includes("phone") || lowerName.includes("mobile")) return <Smartphone className="w-5 h-5" />;
    if (lowerName.includes("server")) return <Server className="w-5 h-5" />;
    if (lowerName.includes("laptop")) return <Laptop className="w-5 h-5" />;
  }

  if (type === "pc") return <Monitor className="w-5 h-5" />;
  if (type === "switch") return <Waypoints className="w-5 h-5" />;
  return <Router className="w-5 h-5" />;
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-[9px] uppercase tracking-[0.18em] text-muted-foreground/60 font-mono">
        {label}
      </Label>
      {children}
    </div>
  );
}

export default function DeviceConfig({
  device,
  allDevices,
  onUpdate,
  onDelete,
  onConnect,
  onPing,
  onShowTable,
  isSimulating,
  pingStatus,
}: DeviceConfigProps) {
  const { t } = useI18n();
  const [pingTarget, setPingTarget] = useState("");

  const otherDevices = allDevices.filter((d) => d.id !== device.id && d.ipAddress);

  const typeColor =
    device.type === "pc"
      ? { text: "text-neon-cyan", border: "border-neon-cyan/40", bg: "bg-neon-cyan/10", raw: "hsl(var(--neon-cyan))" }
      : device.type === "switch"
      ? { text: "text-neon-green", border: "border-neon-green/40", bg: "bg-neon-green/10", raw: "hsl(var(--neon-green))" }
      : { text: "text-neon-orange", border: "border-neon-orange/40", bg: "bg-neon-orange/10", raw: "hsl(var(--neon-orange))" };

  const handlePing = () => {
    if (!pingTarget) return;
    onPing(device.id, pingTarget);
  };

  return (
    <div className="flex flex-col h-full">
      <div
        className="relative px-4 py-4 border-b border-border/20 overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${typeColor.raw}08, transparent 60%)`,
        }}
      >
        <div
          className="absolute top-0 left-0 right-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${typeColor.raw}60, transparent)` }}
        />
        <div className="flex items-center gap-3">
          <div
            className={`relative p-2.5 rounded-xl border-2 ${typeColor.border} ${typeColor.bg} ${typeColor.text}`}
            style={{ boxShadow: `0 0 16px ${typeColor.raw}25` }}
          >
            <DeviceTypeIcon type={device.type} name={device.name} />
            <div
              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-neon-green border-2 border-background led-ring"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className={`font-display text-sm font-bold truncate ${typeColor.text}`} style={{ textShadow: `0 0 10px ${typeColor.raw}50` }}>
              {device.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground/60">
                {t(`device.${device.type}`)}
              </span>
              <span className={`text-[8px] font-mono px-1 rounded ${typeColor.bg} ${typeColor.text} border ${typeColor.border}`}>
                {device.type === "switch" ? "L2" : "L3"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">

        <FieldRow label={t("config.name")}>
          <Input
            value={device.name}
            onChange={(e) => onUpdate(device.id, { name: e.target.value })}
            disabled={isSimulating}
            className="h-8 text-sm bg-secondary/20 border-border/40 focus:border-primary/60 font-mono"
          />
        </FieldRow>

        <FieldRow label={t("config.mac")}>
          <div className="flex items-center gap-2 h-8 px-3 rounded-md bg-muted/20 border border-border/25">
            <Shield className="w-3 h-3 text-muted-foreground/40 flex-shrink-0" />
            <span className="text-xs font-mono text-muted-foreground/70 tracking-wider">{device.macAddress}</span>
          </div>
        </FieldRow>

        {(device.type === "pc" || device.type === "router") && (
          <div className="space-y-3 p-3 rounded-xl border border-border/30" style={{ background: "hsl(var(--card) / 0.5)" }}>
            <div className="flex items-center gap-2 mb-1">
              <Wifi className="w-3 h-3 text-primary/60" />
              <span className="text-[9px] uppercase tracking-widest text-primary/60 font-mono">Network Config</span>
            </div>

            <FieldRow label={t("config.ip")}>
              <Input
                value={device.ipAddress}
                onChange={(e) => onUpdate(device.id, { ipAddress: e.target.value })}
                disabled={isSimulating}
                placeholder="192.168.1.1"
                className={`h-8 text-sm font-mono bg-background/40 ${
                  device.ipAddress && !isValidIp(device.ipAddress)
                    ? "border-destructive/70 focus:border-destructive"
                    : "border-border/40 focus:border-primary/60"
                }`}
              />
            </FieldRow>

            <FieldRow label={t("config.subnet")}>
              <Input
                value={device.subnetMask}
                onChange={(e) => onUpdate(device.id, { subnetMask: e.target.value })}
                disabled={isSimulating}
                placeholder="255.255.255.0"
                className={`h-8 text-sm font-mono bg-background/40 ${
                  device.subnetMask && !isValidSubnetMask(device.subnetMask)
                    ? "border-destructive/70"
                    : "border-border/40"
                }`}
              />
            </FieldRow>

            <FieldRow label={t("config.gateway")}>
              <Input
                value={device.gateway}
                onChange={(e) => onUpdate(device.id, { gateway: e.target.value })}
                disabled={isSimulating}
                placeholder="192.168.1.1"
                className="h-8 text-sm font-mono bg-background/40 border-border/40"
              />
            </FieldRow>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <p className={`text-[9px] uppercase tracking-[0.18em] font-mono ${typeColor.text} opacity-70 mb-2`}>
            {t("config.actions")}
          </p>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onConnect(device.id)}
            className="w-full justify-start gap-2 neon-border hover:bg-primary/10 hover:text-primary text-xs"
          >
            <Link className="w-3.5 h-3.5" /> {t("config.connect")}
          </Button>

          {(device.type === "switch" || device.type === "router") && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onShowTable(device.id)}
              className="w-full justify-start gap-2 border-neon-purple/30 text-neon-purple hover:bg-neon-purple/10 text-xs"
            >
              <Table2 className="w-3.5 h-3.5" />
              {device.type === "switch" ? t("config.mac_table") : t("config.routing_table")}
            </Button>
          )}

          {device.type !== "switch" && otherDevices.length > 0 && (
            <div
              className="space-y-2 p-3 rounded-xl border border-neon-green/20"
              style={{ background: "hsl(var(--neon-green) / 0.04)" }}
            >
              <p className="text-[9px] uppercase tracking-widest text-neon-green/70 font-mono">
                {t("config.ping_target")}
              </p>
              <div className="flex gap-1.5">
                <select
                  value={pingTarget}
                  onChange={(e) => setPingTarget(e.target.value)}
                  className="flex-1 h-8 text-xs rounded-lg border border-border/40 bg-background/50 px-2 text-foreground focus:border-neon-green/50 outline-none"
                >
                  <option value="">{t("config.select_target")}</option>
                  {otherDevices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.ipAddress})
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  onClick={handlePing}
                  disabled={!pingTarget || pingStatus === "pinging"}
                  className={`h-8 px-3 border transition-all disabled:opacity-80 ${
                    pingStatus === "success" 
                      ? "bg-neon-green text-black border-neon-green hover:bg-neon-green/90" 
                      : pingStatus === "failed" 
                      ? "bg-red-500 text-white border-red-500 hover:bg-red-500/90 shadow-[0_0_10px_rgba(239,68,68,0.5)]" 
                      : pingStatus === "pinging"
                      ? "bg-neon-green/10 text-neon-green border-neon-green/50"
                      : "bg-neon-green/15 text-neon-green border-neon-green/30 hover:bg-neon-green/25 opacity-40 disabled:opacity-20"
                  }`}
                >
                  {pingStatus === "pinging" ? (
                    <span className="w-3 h-3 border border-neon-green border-t-transparent rounded-full animate-spin block" />
                  ) : pingStatus === "success" ? (
                    <Check className="w-4 h-4" />
                  ) : pingStatus === "failed" ? (
                    <X className="w-4 h-4" />
                  ) : (
                    <Send className="w-3 h-3" />
                  )}
                </Button>
              </div>
            </div>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={() => onDelete(device.id)}
            disabled={isSimulating}
            className="w-full justify-start gap-2 border-destructive/25 text-destructive hover:bg-destructive/10 text-xs mt-1 disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" /> {t("config.delete")}
          </Button>
        </div>
      </div>
    </div>
  );
}
