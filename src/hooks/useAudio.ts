import { useRef, useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "netsim-sound-enabled";

function createBeep(ctx: AudioContext, freq: number, duration: number, gain: number) {
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  osc.connect(gainNode);
  gainNode.connect(ctx.destination);
  osc.frequency.value = freq;
  osc.type = "sine";
  gainNode.gain.setValueAtTime(0, ctx.currentTime);
  gainNode.gain.linearRampToValueAtTime(gain, ctx.currentTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

export function useAudio() {
  const ctxRef = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === null ? true : saved === "true";
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(enabled));
  }, [enabled]);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    if (ctxRef.current.state === "suspended") {
      ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const playClick = useCallback(() => {
    if (!enabled) return;
    const ctx = getCtx();
    createBeep(ctx, 880, 0.08, 0.06);
  }, [enabled, getCtx]);

  const playConnect = useCallback(() => {
    if (!enabled) return;
    const ctx = getCtx();
    createBeep(ctx, 440, 0.06, 0.05);
    setTimeout(() => createBeep(ctx, 660, 0.08, 0.05), 60);
  }, [enabled, getCtx]);

  const playError = useCallback(() => {
    if (!enabled) return;
    const ctx = getCtx();
    createBeep(ctx, 180, 0.3, 0.08);
  }, [enabled, getCtx]);

  const toggleSound = useCallback(() => {
    setEnabled((prev) => !prev);
  }, []);

  return { playClick, playConnect, playError, soundEnabled: enabled, toggleSound };
}
