import { useState, useCallback, useRef, useEffect } from "react";
import { DeviceType } from "@/types/network";
import { useNetworkSimulator } from "@/hooks/useNetworkSimulator";
import { useI18n } from "@/hooks/useI18n";
import { useAudio } from "@/hooks/useAudio";
import DevicePanel from "@/components/DevicePanel";
import NetworkCanvas from "@/components/NetworkCanvas";
import DeviceConfig from "@/components/DeviceConfig";
import LogPanel from "@/components/LogPanel";
import TableDialog from "@/components/TableDialog";
import WelcomeDialog from "@/components/WelcomeDialog";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import NeuralBackground from "@/components/NeuralBackground";
import BootSequence from "@/components/BootSequence";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Save, Upload, Trash2, Network, HelpCircle, Volume2, VolumeX, Wifi, Play, Pause, RotateCcw } from "lucide-react";

export default function Index() {
  const { t } = useI18n();
  const sim = useNetworkSimulator();
  const audio = useAudio();
  const [dragType, setDragType] = useState<DeviceType | null>(null);
  const [bootDone, setBootDone] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [tableDialog, setTableDialog] = useState<{
    open: boolean;
    deviceId: string;
    type: "mac" | "routing";
  }>({ open: false, deviceId: "", type: "mac" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedDev = sim.devices.find((d) => d.id === sim.selectedDevice);

  const handleBootComplete = () => {
    setBootDone(true);
  };

  const handleCloseWelcome = () => {
    setShowWelcome(false);
  };

  const handleDropDevice = useCallback(
    (x: number, y: number) => {
      if (dragType) {
        sim.addDevice(dragType, x, y);
        audio.playClick();
        setDragType(null);
      }
    },
    [dragType, sim, audio]
  );

  const handleConnectTo = useCallback(
    (id: string) => {
      if (sim.connectingFrom && sim.connectingFrom !== id) {
        sim.connectDevices(sim.connectingFrom, id);
        sim.setConnectingFrom(null);
        audio.playConnect();
      }
    },
    [sim, audio]
  );

  const handleDeviceClick = useCallback(
    (_id: string) => {
      audio.playClick();
    },
    [audio]
  );

  const handleShowTable = (deviceId: string) => {
    const dev = sim.devices.find((d) => d.id === deviceId);
    if (!dev) return;
    setTableDialog({
      open: true,
      deviceId,
      type: dev.type === "switch" ? "mac" : "routing",
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && sim.pingMode !== "idle") {
        sim.cancelPingMode();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sim]);

  return (
    <>
      {!bootDone && <BootSequence onComplete={handleBootComplete} />}

      <div
        className={`flex flex-col h-screen bg-background text-foreground ${bootDone ? "app-revealed" : "opacity-0"}`}
      >
        <div className="flex flex-1 overflow-hidden">

          <aside className="w-64 border-r border-border/50 glass flex-shrink-0 flex flex-col z-20">
            <div className="p-5 border-b border-border/20 flex flex-col gap-5 bg-background/50">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="p-1.5 rounded-lg bg-primary/10 neon-glow mt-0.5">
                    <Network className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex flex-col">
                    <h1 className="text-sm font-display font-bold tracking-wider leading-tight title-sweep">
                      NetSim Pro
                    </h1>
                    <p className="text-[8px] text-primary/70 uppercase tracking-widest leading-tight mt-1">
                      Visual Network Topology<br />Simulator
                    </p>
                  </div>
                </div>
                {sim.isSimulating && (
                  <div className="px-2 py-0.5 rounded-full border border-neon-green bg-neon-green/10 text-neon-green text-[9px] font-bold tracking-widest animate-pulse shadow-[0_0_8px_rgba(57,255,20,0.5)] mt-1">
                    LIVE
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <LanguageSwitcher />
                </div>
                <button
                  onClick={audio.toggleSound}
                  title={audio.soundEnabled ? "Mute sounds" : "Enable sounds"}
                  className={`p-1.5 rounded-lg border transition-all text-[10px] ${audio.soundEnabled
                    ? "border-neon-cyan/30 text-neon-cyan bg-neon-cyan/10 hover:bg-neon-cyan/20"
                    : "border-border/30 text-muted-foreground hover:bg-secondary/50"
                    }`}
                >
                  {audio.soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) sim.loadTopology(file);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="flex-1 overflow-y-auto flex flex-col gap-6 py-4">
              <DevicePanel onDragStart={setDragType} />

              <div className="px-4 space-y-2">
                <h3 className="text-[10px] font-display font-semibold uppercase tracking-[0.2em] text-primary neon-text mb-3">
                  {t("sidebar.tools")}
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={sim.startPingMode}
                  disabled={!sim.isSimulating}
                  className={`w-full justify-start gap-2 ${sim.pingMode !== "idle"
                    ? "bg-neon-purple/20 text-neon-purple border-neon-purple/50"
                    : "border-neon-purple/20 text-neon-purple hover:bg-neon-purple/10"
                    } disabled:opacity-40`}
                >
                  <Network className="w-4 h-4" /> {t("sidebar.ping")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowWelcome(true)}
                  className="w-full justify-start gap-2 border-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/10"
                >
                  <HelpCircle className="w-4 h-4" /> {t("app.info")}
                </Button>
              </div>

              <div className="px-4 space-y-2">
                <h3 className="text-[10px] font-display font-semibold uppercase tracking-[0.2em] text-primary neon-text mb-3">
                  Simulation
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={sim.startSimulation}
                  disabled={sim.isSimulating}
                  className={`w-full justify-start gap-2 transition-all duration-300 ${
                    sim.isSimulating 
                      ? "bg-neon-green/20 border-neon-green text-neon-green shadow-[0_0_15px_rgba(57,255,20,0.4)] opacity-100" 
                      : "border-neon-green/20 text-neon-green hover:bg-neon-green/10"
                  }`}
                >
                  <Play className="w-4 h-4" /> {t("sim.start")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={sim.stopSimulation}
                  disabled={!sim.isSimulating}
                  className={`w-full justify-start gap-2 transition-all duration-300 ${
                    !sim.isSimulating 
                      ? "bg-red-500/20 border-red-500 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)] opacity-100" 
                      : "border-red-500/20 text-red-500 hover:bg-red-500/10 opacity-60"
                  }`}
                >
                  <div className="w-2.5 h-2.5 bg-current rounded-sm shadow-sm" /> {t("sim.stop")}
                </Button>
              </div>

              <div className="px-4 space-y-2">
                <h3 className="text-[10px] font-display font-semibold uppercase tracking-[0.2em] text-primary neon-text mb-3">
                  {t("sidebar.topology")}
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={sim.saveTopology}
                  className="w-full justify-start gap-2 neon-border hover:bg-primary/10"
                >
                  <Save className="w-4 h-4" /> {t("app.save")} {t("sidebar.topology")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full justify-start gap-2 neon-border hover:bg-primary/10"
                >
                  <Upload className="w-4 h-4" /> {t("app.load")} {t("sidebar.topology")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={sim.clearAll}
                  className="w-full justify-start gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-4 h-4" /> {t("sidebar.clear_all")}
                </Button>
              </div>
            </div>

            <div className="p-4 border-t border-border/20 text-[9px] text-muted-foreground/60 space-y-2 leading-snug bg-background/50">
              <p className="font-semibold text-primary/60 uppercase tracking-widest mb-3 text-[10px]">
                {t("sidebar.help")}
              </p>
              <p>• {t("sidebar.help1")}</p>
              <p>• {t("sidebar.help2")}</p>
              <p>• {t("sidebar.help3")}</p>
            </div>
          </aside>

          <main className="flex-1 relative overflow-hidden canvas-scan">
            <NeuralBackground />
            <div className="relative z-10 w-full h-full">
              <NetworkCanvas
                devices={sim.devices}
                cables={sim.cables}
                packets={sim.packets}
                selectedDevice={sim.selectedDevice}
                connectingFrom={sim.connectingFrom}
                pingMode={sim.pingMode}
                pingSource={sim.pingSource}
                isSimulating={sim.isSimulating}
                onDropDevice={handleDropDevice}
                onMoveDevice={sim.moveDevice}
                onSelectDevice={sim.setSelectedDevice}
                onConnectTo={handleConnectTo}
                onPingDeviceClick={sim.handlePingDeviceClick}
                onDeviceClick={handleDeviceClick}
                onDeleteCable={sim.deleteCable}
              />
            </div>
          </main>

          <div className="holographic-panel w-72 border-l border-neon-cyan/15 flex-shrink-0 flex flex-col">
            <div className="holographic-panel-inner flex-1 flex flex-col h-full glass">
              <div className="flex-1 overflow-y-auto border-b border-border/30">
                {selectedDev ? (
                  <DeviceConfig
                    device={selectedDev}
                    allDevices={sim.devices}
                    isSimulating={sim.isSimulating}
                    onUpdate={sim.updateDevice}
                    onDelete={sim.deleteDevice}
                    onConnect={sim.startConnect}
                    onPing={sim.simulatePing}
                    onShowTable={handleShowTable}
                    pingStatus={sim.pingStatuses[selectedDev.id]}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground text-xs p-6 text-center">
                    <div>
                      <div className="w-12 h-12 rounded-2xl bg-secondary/30 flex items-center justify-center mx-auto mb-3 border border-border/30">
                        <Network className="w-5 h-5 text-muted-foreground/50" />
                      </div>
                      <p>{t("config.select_device")}</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="h-72 flex-shrink-0">
                <LogPanel logs={sim.logs} />
              </div>
            </div>
          </div>
        </div>

        <footer className="h-7 border-t border-border/20 glass text-[9px] text-muted-foreground/80 flex items-center justify-between px-5 py-1 z-20 flex-shrink-0 bg-background/80">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-1.5 rounded-full bg-neon-green led-ring" />
            <span className="uppercase tracking-widest text-primary/70">{t("status.active")}</span>
          </div>
          <div className="flex items-center gap-4 uppercase tracking-widest font-mono">
            <span>{sim.devices.length} {t("status.nodes")}</span>
            <span>{sim.cables.length} {t("status.links")}</span>
          </div>
        </footer>

        <WelcomeDialog open={showWelcome} onClose={handleCloseWelcome} />

        <TableDialog
          open={tableDialog.open}
          onClose={() => setTableDialog((prev) => ({ ...prev, open: false }))}
          title={
            tableDialog.type === "mac"
              ? t("config.mac_table")
              : t("config.routing_table")
          }
          type={tableDialog.type}
          macEntries={
            tableDialog.type === "mac" ? sim.getMacTable(tableDialog.deviceId) : undefined
          }
          routingEntries={
            tableDialog.type === "routing"
              ? sim.getRoutingTable(tableDialog.deviceId)
              : undefined
          }
        />
      </div>
    </>
  );
}
