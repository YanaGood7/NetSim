import { useState, useCallback, useRef } from "react";
import {
  NetworkDevice,
  Cable,
  DeviceType,
  SimulationLog,
  PacketAnimation,
  Topology,
} from "@/types/network";
import {
  generateId,
  generateMacAddress,
  areOnSameSubnet,
  findPath,
  isValidIp,
} from "@/utils/networkUtils";

let deviceCounters = { pc: 1, switch: 1, router: 1 };

export function useNetworkSimulator() {
  const [devices, setDevices] = useState<NetworkDevice[]>(() => {
    return [
      { id: "sw1", type: "switch", name: "Switch1", x: 400, y: 300, ipAddress: "", subnetMask: "255.255.255.0", gateway: "", macAddress: generateMacAddress() },
      { id: "pc1", type: "pc", name: "PC1", x: 200, y: 150, ipAddress: "192.168.1.10", subnetMask: "255.255.255.0", gateway: "", macAddress: generateMacAddress() },
      { id: "pc2", type: "pc", name: "PC2", x: 600, y: 150, ipAddress: "192.168.1.11", subnetMask: "255.255.255.0", gateway: "", macAddress: generateMacAddress() },
      { id: "pc3", type: "pc", name: "PC3", x: 400, y: 500, ipAddress: "192.168.1.12", subnetMask: "255.255.255.0", gateway: "", macAddress: generateMacAddress() }
    ];
  });
  const [cables, setCables] = useState<Cable[]>(() => {
    return [
      { id: generateId(), from: "sw1", to: "pc1" },
      { id: generateId(), from: "sw1", to: "pc2" },
      { id: generateId(), from: "sw1", to: "pc3" }
    ];
  });
  const [logs, setLogs] = useState<SimulationLog[]>([]);
  const [packets, setPackets] = useState<PacketAnimation[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);

  // Ping mode: idle | select-source | select-dest
  const [pingMode, setPingMode] = useState<"idle" | "select-source" | "select-dest">("idle");
  const [pingSource, setPingSource] = useState<string | null>(null);
  const [pingStatuses, setPingStatuses] = useState<Record<string, "pinging" | "success" | "failed">>({});

  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const isSimulatingRef = useRef<boolean>(false);
  const simulationIdRef = useRef<number>(0);

  const animFrameRef = useRef<number>(0);

  const addLog = useCallback((message: string, type: SimulationLog["type"] = "info") => {
    setLogs(prev => [{ timestamp: new Date(), message, type }, ...prev].slice(0, 100));
  }, []);

  // Enter ping mode — user will click source then destination on the canvas
  const startPingMode = useCallback(() => {
    setPingMode("select-source");
    setPingSource(null);
    addLog("PING MODE: Click a source device on the canvas.");
  }, [addLog]);

  // Cancel ping mode
  const cancelPingMode = useCallback(() => {
    setPingMode("idle");
    setPingSource(null);
  }, []);

  const addDevice = useCallback((type: DeviceType, x: number, y: number) => {
    const name = `${type.charAt(0).toUpperCase() + type.slice(1)}${deviceCounters[type]++}`;
    const device: NetworkDevice = {
      id: generateId(),
      type,
      name,
      x,
      y,
      ipAddress: "",
      subnetMask: "255.255.255.0",
      gateway: "",
      macAddress: generateMacAddress(),
    };
    setDevices(prev => [...prev, device]);
    addLog(`Added ${type} "${name}"`);
  }, [addLog]);

  const moveDevice = useCallback((id: string, x: number, y: number) => {
    setDevices(prev => prev.map(d => (d.id === id ? { ...d, x, y } : d)));
  }, []);

  const updateDevice = useCallback((id: string, updates: Partial<NetworkDevice>) => {
    setDevices(prev => prev.map(d => (d.id === id ? { ...d, ...updates } : d)));
    addLog(`Updated device configuration`);
  }, [addLog]);

  const deleteDevice = useCallback((id: string) => {
    setDevices(prev => prev.filter(d => d.id !== id));
    setCables(prev => prev.filter(c => c.from !== id && c.to !== id));
    setSelectedDevice(null);
    addLog(`Deleted device`);
  }, [addLog]);

  const connectDevices = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    const exists = cables.some(
      c => (c.from === fromId && c.to === toId) || (c.from === toId && c.to === fromId)
    );
    if (exists) {
      addLog("Devices are already connected", "error");
      return;
    }
    const cable: Cable = { id: generateId(), from: fromId, to: toId };
    setCables(prev => [...prev, cable]);
    const fromDev = devices.find(d => d.id === fromId);
    const toDev = devices.find(d => d.id === toId);
    addLog(`Connected ${fromDev?.name} ↔ ${toDev?.name}`);
  }, [cables, devices, addLog]);

  const deleteCable = useCallback((id: string) => {
    setCables(prev => prev.filter(c => c.id !== id));
    addLog("Removed cable");
  }, [addLog]);

  const startConnect = useCallback((deviceId: string) => {
    setConnectingFrom(deviceId);
    addLog("Click another device to connect...");
  }, [addLog]);

  const startSimulation = useCallback(() => {
    setIsSimulating(true);
    isSimulatingRef.current = true;
    addLog("Simulation started");
  }, [addLog]);

  const stopSimulation = useCallback(() => {
    setIsSimulating(false);
    isSimulatingRef.current = false;
    simulationIdRef.current++;
    setPackets([]);
    setPingMode("idle");
    setPingSource(null);
    setPingStatuses({});
    addLog("Simulation stopped");
  }, [addLog]);

  const simulatePing = useCallback((fromId: string, toId: string) => {
    const fromDev = devices.find(d => d.id === fromId);
    const toDev = devices.find(d => d.id === toId);
    if (!fromDev || !toDev) return;

    if (!isSimulatingRef.current) {
      startSimulation();
    }

    setPingStatuses(prev => ({ ...prev, [fromId]: "pinging" }));
    addLog(`Pinging ${toDev.ipAddress || toDev.name} from ${fromDev.ipAddress || fromDev.name}...`);

    let isSuccess = false;
    let failErrorMessage = "";
    let pathSegments: string[] = [];
    let fullPathHops = 0;

    if (!isValidIp(fromDev.ipAddress) || !isValidIp(toDev.ipAddress)) {
      failErrorMessage = "Ping failed: Invalid IP configuration.";
    } else {
      const fullPath = findPath(fromId, toId, cables);
      if (!fullPath) {
        failErrorMessage = "Request timed out.";
      } else {
        const sameSubnet = areOnSameSubnet(
          fromDev.ipAddress, fromDev.subnetMask,
          toDev.ipAddress, toDev.subnetMask
        );

        if (!sameSubnet) {
          const hasRouter = fullPath.some(id => devices.find(d => d.id === id)?.type === "router");
          if (!hasRouter) {
            failErrorMessage = `Reply from ${fromDev.gateway || fromDev.ipAddress}: Destination host unreachable.`;
            pathSegments = fullPath.slice(0, 2);
          } else {
            isSuccess = true;
            pathSegments = fullPath;
          }
        } else {
          isSuccess = true;
          pathSegments = fullPath;
        }
      }
    }

    if (!isSuccess && pathSegments.length === 0) {
      const neighbors = cables.filter(c => c.from === fromId || c.to === fromId)
                              .map(c => c.from === fromId ? c.to : c.from);
      if (neighbors.length > 0) {
        pathSegments = [fromId, neighbors[0]];
      } else {
        pathSegments = [fromId];
      }
    }

    if (isSuccess) fullPathHops = pathSegments.length - 1;

    if (pathSegments.length > 1) {
      const pathNames = pathSegments.map(id => devices.find(d => d.id === id)?.name ?? id).join(" → ");
      addLog(`Route: ${pathNames}`);
    }

    const animateAlongPath = (segments: string[], isReply: boolean) => {
      let currentSegment = 0;
      const packetId = generateId();
      const currentSimId = simulationIdRef.current;

      const finishPing = (success: boolean) => {
        if (success) {
          const delayMs = fullPathHops * (Math.floor(Math.random() * 10) + 15);
          const ttl = 64 - fullPathHops;
          addLog(`Reply from ${toDev.ipAddress}: bytes=32 time=${delayMs}ms TTL=${ttl}`, "success");
          setPingStatuses(prev => ({ ...prev, [fromId]: "success" }));
        } else {
          addLog(failErrorMessage, "error");
          setPingStatuses(prev => ({ ...prev, [fromId]: "failed" }));
        }
        
        setTimeout(() => {
          setPingStatuses(prev => {
            const next = { ...prev };
            delete next[fromId];
            return next;
          });
        }, 3000);
      };

      const animateSegment = () => {
        if (currentSimId !== simulationIdRef.current || !isSimulatingRef.current) {
          setPingStatuses(prev => {
            const next = { ...prev };
            delete next[fromId];
            return next;
          });
          return; 
        }

        if (segments.length <= 1) {
          setPackets(prev => [...prev, {
            id: packetId,
            fromId,
            toId: fromId,
            progress: 0,
            type: "request",
            status: "dropped"
          }]);
          setTimeout(() => {
             setPackets(prev => prev.filter(p => p.id !== packetId));
             finishPing(false);
          }, 800);
          return;
        }

        if (currentSegment >= segments.length - 1) {
          if (!isSuccess) {
            setPackets(prev =>
              prev.map(p => (p.id === packetId ? { ...p, status: "dropped" } : p))
            );
            setTimeout(() => {
              setPackets(prev => prev.filter(p => p.id !== packetId));
              finishPing(false);
            }, 800);
          } else {
            setPackets(prev => prev.filter(p => p.id !== packetId));
            if (isReply) {
              finishPing(true);
            } else {
              setTimeout(() => animateAlongPath([...segments].reverse(), true), 300);
            }
          }
          return;
        }

        const segFrom = segments[currentSegment];
        const segTo = segments[currentSegment + 1];

        setPackets(prev => [
          ...prev.filter(p => p.id !== packetId),
          {
            id: packetId,
            fromId: segFrom,
            toId: segTo,
            progress: 0,
            type: isReply ? "reply" : "request",
            status: "in-progress",
          },
        ]);

        let progress = 0;
        let lastTime = performance.now();
        
        const step = (now: number) => {
          if (currentSimId !== simulationIdRef.current || !isSimulatingRef.current) {
            return;
          }
          
          const dt = Math.max(16, now - lastTime);
          lastTime = now;
          progress += (dt / 1000) * 0.7; // ~1.4 seconds per hop
          
          if (progress >= 1) {
            currentSegment++;
            animateSegment();
            return;
          }
          setPackets(prev =>
            prev.map(p => (p.id === packetId ? { ...p, progress } : p))
          );
          animFrameRef.current = requestAnimationFrame(step);
        };
        animFrameRef.current = requestAnimationFrame(step);
      };

      animateSegment();
    };

    animateAlongPath(pathSegments, false);
  }, [devices, cables, addLog, startSimulation]);

  // Handle a canvas click during ping mode
  const handlePingDeviceClick = useCallback((deviceId: string) => {
    if (pingMode === "select-source") {
      const dev = devices.find(d => d.id === deviceId);
      if (!dev) return;
      if (dev.type === "switch") {
        addLog("Ping source must be a PC or Router, not a Switch.", "error");
        return;
      }
      setPingSource(deviceId);
      setPingMode("select-dest");
      addLog(`Ping source: ${dev.name} (${dev.ipAddress || "no IP"}). Now click a destination.`);
    } else if (pingMode === "select-dest" && pingSource) {
      if (deviceId === pingSource) {
        addLog("Source and destination cannot be the same device.", "error");
        return;
      }
      setPingMode("idle");
      setPingSource(null);
      simulatePing(pingSource, deviceId);
    }
  }, [pingMode, pingSource, devices, addLog, simulatePing]);

  const getMacTable = useCallback((deviceId: string) => {
    const device = devices.find(d => d.id === deviceId);
    if (!device || device.type !== "switch") return [];

    const connectedCables = cables.filter(c => c.from === deviceId || c.to === deviceId);
    return connectedCables.map((cable, i) => {
      const otherId = cable.from === deviceId ? cable.to : cable.from;
      const otherDev = devices.find(d => d.id === otherId);
      return {
        macAddress: otherDev?.macAddress || "unknown",
        port: `Fa0/${i + 1}`,
        deviceName: otherDev?.name || "unknown",
      };
    });
  }, [devices, cables]);

  const getRoutingTable = useCallback((deviceId: string) => {
    const device = devices.find(d => d.id === deviceId);
    if (!device || device.type !== "router") return [];

    const connectedCables = cables.filter(c => c.from === deviceId || c.to === deviceId);
    const entries = connectedCables.map((cable, i) => {
      const otherId = cable.from === deviceId ? cable.to : cable.from;
      const otherDev = devices.find(d => d.id === otherId);
      if (!otherDev || !isValidIp(otherDev.ipAddress)) {
        return null;
      }
      const parts = otherDev.ipAddress.split(".");
      return {
        network: `${parts[0]}.${parts[1]}.${parts[2]}.0`,
        mask: otherDev.subnetMask || "255.255.255.0",
        nextHop: "directly connected",
        interface: `Gig0/${i}`,
      };
    });
    return entries.filter(Boolean);
  }, [devices, cables]);

  const saveTopology = useCallback(() => {
    const topology: Topology = { devices, cables };
    const json = JSON.stringify(topology, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "network-topology.json";
    a.click();
    URL.revokeObjectURL(url);
    addLog("Topology saved to file", "success");
  }, [devices, cables, addLog]);

  const loadTopology = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const topology: Topology = JSON.parse(e.target?.result as string);
        setDevices(topology.devices);
        setCables(topology.cables);
        setSelectedDevice(null);
        addLog("Topology loaded from file", "success");
      } catch {
        addLog("Failed to load topology: invalid file", "error");
      }
    };
    reader.readAsText(file);
  }, [addLog]);

  const clearAll = useCallback(() => {
    setDevices([]);
    setCables([]);
    setSelectedDevice(null);
    setConnectingFrom(null);
    setPingMode("idle");
    setPingSource(null);
    setIsSimulating(false);
    isSimulatingRef.current = false;
    simulationIdRef.current++;
    setPackets([]);
    setLogs([]);
    setPingStatuses({});
    deviceCounters = { pc: 1, switch: 1, router: 1 };
    addLog("Canvas cleared");
  }, [addLog]);

  return {
    devices,
    cables,
    logs,
    packets,
    selectedDevice,
    connectingFrom,
    pingMode,
    pingSource,
    setSelectedDevice,
    setConnectingFrom,
    addDevice,
    moveDevice,
    updateDevice,
    deleteDevice,
    connectDevices,
    deleteCable,
    startConnect,
    simulatePing,
    startPingMode,
    cancelPingMode,
    handlePingDeviceClick,
    getMacTable,
    getRoutingTable,
    saveTopology,
    loadTopology,
    clearAll,
    isSimulating,
    startSimulation,
    stopSimulation,
    pingStatuses,
  };
}
