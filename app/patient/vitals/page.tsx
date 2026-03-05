"use client";

import { useEffect, useState, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { ref, onValue, set, remove } from "firebase/database";
import { db } from "@/lib/firebase";
import AppBackground from "@/components/AppBackground";
import { motion, AnimatePresence, useSpring, useMotionValue, animate } from "framer-motion";

// ─── Types ────────────────────────────────────────────────────────────────────

interface DeviceVitals {
  heartRate: number;
  spo2: number;
  timestamp: number;
}

interface Device {
  id: string;
  name: string;
  nickname: string;
  status: "assigned" | "unassigned";
  lastSeen: number;
  vitals?: DeviceVitals;
}

interface UnassignedDevice {
  id: string;
  name: string;
  lastSeen: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function classifyTimestamp(ts: number): "never" | "legacy" | "unix_sec" | "unix_ms" {
  if (!ts) return "never";
  if (ts >= 1_000_000_000_000) return "unix_ms";
  if (ts >= 1_000_000_000) return "unix_sec";
  return "legacy";
}

function toUnixSeconds(ts: number): number | null {
  const kind = classifyTimestamp(ts);
  if (kind === "never" || kind === "legacy") return null;
  if (kind === "unix_ms") return ts / 1000;
  return ts;
}

function isAlive(lastSeen: number): boolean {
  const sec = toUnixSeconds(lastSeen);
  if (sec === null) return false;
  return Date.now() / 1000 - sec < 30;
}

function formatLastSeen(lastSeen: number): string {
  const kind = classifyTimestamp(lastSeen);
  if (kind === "never") return "Never seen";
  if (kind === "legacy") return "Unknown";
  const sec = toUnixSeconds(lastSeen)!;
  const diff = Math.floor(Date.now() / 1000 - sec);
  if (diff < 5) return "Just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

// ─── Animated Counter ─────────────────────────────────────────────────────────

function AnimatedNumber({ value, color }: { value: number; color: string }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const controls = animate(prevRef.current, value, {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    prevRef.current = value;
    return controls.stop;
  }, [value]);

  return (
    <span style={{ color, fontFamily: "'Space Mono', monospace" }} className="text-2xl font-bold tabular-nums leading-none">
      {display}
    </span>
  );
}

// ─── Pulse Ring ───────────────────────────────────────────────────────────────

function PulseRing({ alive }: { alive: boolean }) {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0">
      {alive && (
        <motion.span
          className="absolute inline-flex h-full w-full rounded-full"
          style={{ backgroundColor: "#22d3ee" }}
          animate={{ scale: [1, 2.2, 1], opacity: [0.7, 0, 0.7] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <span
        className="relative inline-flex rounded-full h-2.5 w-2.5 transition-colors duration-700"
        style={{ backgroundColor: alive ? "#22d3ee" : "#334155" }}
      />
    </span>
  );
}

// ─── Heart Beat SVG ───────────────────────────────────────────────────────────

function HeartbeatLine({ active }: { active: boolean }) {
  return (
    <svg width="60" height="24" viewBox="0 0 60 24" fill="none" className="opacity-40">
      <motion.polyline
        points="0,12 8,12 12,4 16,20 20,12 24,12 30,2 36,22 40,12 52,12 60,12"
        stroke="#22d3ee"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        animate={active ? { pathLength: [0, 1], opacity: [0.3, 1, 0.3] } : { opacity: 0.2 }}
        transition={active ? { duration: 2, repeat: Infinity, ease: "linear" } : {}}
      />
    </svg>
  );
}

// ─── Vital Row ────────────────────────────────────────────────────────────────

function VitalRow({
  icon,
  label,
  value,
  unit,
  color,
  normal,
  barWidth,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  unit: string;
  color: string;
  normal: string;
  barWidth: number; // 0–100
}) {
  return (
    <motion.div
      className="rounded-2xl px-4 py-3.5 relative overflow-hidden"
      style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(255,255,255,0.04)" }}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Subtle glow behind bar */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: `radial-gradient(ellipse 60% 40% at 50% 100%, ${color}10, transparent)`
      }} />

      <div className="flex items-center gap-3 mb-2.5">
        <div
          className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${color}14`, border: `1px solid ${color}22` }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium" style={{ color: "#64748b", letterSpacing: "0.04em" }}>{label}</p>
        </div>
        <div className="text-right shrink-0 flex items-baseline gap-1">
          <AnimatedNumber value={value} color={color} />
          <span className="text-xs" style={{ color: "#475569" }}>{unit}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.05)" }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }}
          initial={{ width: 0 }}
          animate={{ width: `${barWidth}%` }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      <p className="text-[10px] mt-1.5" style={{ color: "#334155" }}>Normal: {normal}</p>
    </motion.div>
  );
}

// ─── Device Card ──────────────────────────────────────────────────────────────

function DeviceCard({ device, onConfigure, index }: { device: Device; onConfigure: (d: Device) => void; index: number }) {
  const alive = isAlive(device.lastSeen);
  const hr = device.vitals?.heartRate ?? 0;
  const spo2 = device.vitals?.spo2 ?? 0;

  // HR bar: 60–100 normal; clamp 40–180
  const hrBar = hr ? Math.min(100, Math.max(0, ((hr - 40) / 140) * 100)) : 0;
  // SpO2 bar: 95–100 normal; clamp 80–100
  const spo2Bar = spo2 ? Math.min(100, Math.max(0, ((spo2 - 80) / 20) * 100)) : 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, y: -10 }}
      transition={{ duration: 0.45, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className="relative rounded-3xl p-5 border"
      style={{
        background: "rgba(10,18,36,0.75)",
        borderColor: alive ? "rgba(34,211,238,0.18)" : "rgba(51,65,85,0.4)",
        backdropFilter: "blur(20px)",
        boxShadow: alive
          ? "0 0 0 1px rgba(34,211,238,0.06) inset, 0 12px 40px rgba(0,0,0,0.5), 0 0 60px rgba(34,211,238,0.04)"
          : "0 8px 24px rgba(0,0,0,0.4)",
      }}
    >
      {/* Top accent line */}
      {alive && (
        <motion.div
          className="absolute top-0 left-6 right-6 h-px rounded-full"
          style={{ background: "linear-gradient(90deg, transparent, rgba(34,211,238,0.5), transparent)" }}
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
      )}

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <PulseRing alive={alive} />
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-wide truncate" style={{ color: "#e2e8f0", fontFamily: "'DM Sans', sans-serif" }}>
              {device.nickname || device.name}
            </p>
            <p className="text-[11px] mt-0.5 flex items-center gap-1.5" style={{ color: "#475569" }}>
              <span className="font-mono">{device.id.length > 14 ? `${device.id.slice(0, 14)}…` : device.id}</span>
              <span style={{ color: "#1e293b" }}>·</span>
              {alive
                ? <span style={{ color: "#22d3ee" }} className="font-medium">Live</span>
                : <span>{formatLastSeen(device.lastSeen)}</span>}
            </p>
          </div>
        </div>

        <motion.button
          onClick={() => onConfigure(device)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="text-[11px] px-3 py-1.5 rounded-xl border transition-colors shrink-0 ml-2 font-medium"
          style={{
            borderColor: "rgba(51,65,85,0.6)",
            color: "#64748b",
            background: "rgba(15,23,42,0.6)",
          }}
        >
          ⚙ Config
        </motion.button>
      </div>

      {/* Vitals */}
      {hr > 0 ? (
        <div className="space-y-2.5">
          <VitalRow
            icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" strokeWidth="2.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>}
            label="Heart Rate"
            value={hr}
            unit="bpm"
            color="#f43f5e"
            normal="60–100 bpm"
            barWidth={hrBar}
          />
          <VitalRow
            icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2.5"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>}
            label="Blood Oxygen (SpO₂)"
            value={spo2}
            unit="%"
            color="#22d3ee"
            normal="95–100%"
            barWidth={spo2Bar}
          />
        </div>
      ) : (
        <div className="rounded-2xl py-7 text-center" style={{ background: "rgba(15,23,42,0.5)", border: "1px dashed rgba(51,65,85,0.4)" }}>
          <HeartbeatLine active={alive} />
          <p className="text-xs mt-2" style={{ color: "#334155" }}>
            {alive ? "Waiting for vitals…" : "Device offline"}
          </p>
        </div>
      )}
    </motion.div>
  );
}

// ─── Configure Modal ──────────────────────────────────────────────────────────

function ConfigureModal({ device, patientId, onClose }: { device: Device; patientId: string; onClose: () => void }) {
  const [nickname, setNickname] = useState(device.nickname || device.name);
  const [saving, setSaving] = useState(false);
  const [unlinking, setUnlinking] = useState(false);

  async function handleSave() {
    setSaving(true);
    await set(ref(db, `devices/${device.id}/nickname`), nickname.trim() || device.name);
    setSaving(false);
    onClose();
  }

  async function handleUnlink() {
    setUnlinking(true);
    await Promise.all([
      set(ref(db, `devices/${device.id}/patientId`), ""),
      set(ref(db, `devices/${device.id}/status`), "unassigned"),
      remove(ref(db, `vitals/${patientId}/${device.id}`)),
    ]);
    setUnlinking(false);
    onClose();
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: "rgba(0,0,0,0.65)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          className="w-full max-w-md rounded-3xl p-6 border"
          style={{
            background: "rgba(8,15,30,0.97)",
            borderColor: "rgba(34,211,238,0.2)",
            boxShadow: "0 0 80px rgba(34,211,238,0.07), 0 32px 80px rgba(0,0,0,0.7)",
            backdropFilter: "blur(30px)",
          }}
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 10 }}
          transition={{ type: "spring", damping: 26, stiffness: 300 }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold" style={{ color: "#e2e8f0", fontFamily: "'DM Sans', sans-serif" }}>Configure Device</h2>
              <p className="text-xs mt-0.5 font-mono" style={{ color: "#334155" }}>{device.id}</p>
            </div>
            <motion.button
              onClick={onClose}
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-lg"
              style={{ background: "rgba(30,41,59,0.8)", color: "#475569" }}
            >×</motion.button>
          </div>

          <label className="block mb-5">
            <span className="text-xs font-semibold mb-2 block tracking-widest uppercase" style={{ color: "#475569" }}>Nickname</span>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full rounded-2xl px-4 py-3 text-sm outline-none border transition-all"
              style={{
                background: "rgba(15,23,42,0.9)",
                borderColor: "rgba(51,65,85,0.6)",
                color: "#e2e8f0",
                fontFamily: "'DM Sans', sans-serif",
              }}
              onFocus={(e) => { (e.target as HTMLElement).style.borderColor = "rgba(34,211,238,0.5)"; (e.target as HTMLElement).style.boxShadow = "0 0 0 3px rgba(34,211,238,0.06)"; }}
              onBlur={(e) => { (e.target as HTMLElement).style.borderColor = "rgba(51,65,85,0.6)"; (e.target as HTMLElement).style.boxShadow = "none"; }}
            />
          </label>

          <div className="flex gap-3 mt-6">
            <motion.button
              onClick={handleSave}
              disabled={saving}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 py-3 rounded-2xl text-sm font-semibold"
              style={{ background: "linear-gradient(135deg, #0891b2, #2563eb)", color: "#fff", opacity: saving ? 0.6 : 1 }}
            >
              {saving ? "Saving…" : "Save Changes"}
            </motion.button>
            <motion.button
              onClick={handleUnlink}
              disabled={unlinking}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 py-3 rounded-2xl text-sm font-semibold border"
              style={{ borderColor: "rgba(239,68,68,0.35)", color: "#f87171", background: "rgba(239,68,68,0.06)", opacity: unlinking ? 0.6 : 1 }}
            >
              {unlinking ? "Unlinking…" : "Unlink"}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Add Device Modal ─────────────────────────────────────────────────────────

function AddDeviceModal({ patientId, onClose }: { patientId: string; onClose: () => void }) {
  const [available, setAvailable] = useState<UnassignedDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [linking, setLinking] = useState<string | null>(null);

  useEffect(() => {
    const r = ref(db, "unassignedDevices");
    const unsub = onValue(r, (snap) => {
      const val = snap.val() ?? {};
      const list: UnassignedDevice[] = Object.entries(val).map(([id, d]: [string, any]) => ({ id, name: d.name, lastSeen: d.lastSeen }));
      setAvailable(list.sort((a, b) => (isAlive(b.lastSeen) ? 1 : 0) - (isAlive(a.lastSeen) ? 1 : 0)));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  async function linkDevice(deviceId: string) {
    setLinking(deviceId);
    await set(ref(db, `devices/${deviceId}/patientId`), patientId);
    await set(ref(db, `devices/${deviceId}/status`), "assigned");
    await remove(ref(db, `unassignedDevices/${deviceId}`));
    setLinking(null);
    onClose();
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: "rgba(0,0,0,0.65)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          className="w-full max-w-md rounded-3xl p-6 border"
          style={{
            background: "rgba(8,15,30,0.97)",
            borderColor: "rgba(34,211,238,0.2)",
            boxShadow: "0 0 80px rgba(34,211,238,0.07), 0 32px 80px rgba(0,0,0,0.7)",
            backdropFilter: "blur(30px)",
          }}
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 10 }}
          transition={{ type: "spring", damping: 26, stiffness: 300 }}
        >
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-bold" style={{ color: "#e2e8f0", fontFamily: "'DM Sans', sans-serif" }}>Add Device</h2>
            <motion.button
              onClick={onClose}
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-lg"
              style={{ background: "rgba(30,41,59,0.8)", color: "#475569" }}
            >×</motion.button>
          </div>
          <p className="text-xs mb-5" style={{ color: "#334155" }}>Unassigned devices · online first</p>

          {loading ? (
            <div className="py-12 text-center">
              <motion.div
                className="w-8 h-8 rounded-full border-2 mx-auto"
                style={{ borderColor: "rgba(34,211,238,0.3)", borderTopColor: "#22d3ee" }}
                animate={{ rotate: 360 }}
                transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
              />
              <p className="text-xs mt-3" style={{ color: "#334155" }}>Scanning for devices…</p>
            </div>
          ) : available.length === 0 ? (
            <div className="rounded-2xl py-10 text-center" style={{ background: "rgba(15,23,42,0.5)", border: "1px dashed rgba(51,65,85,0.4)" }}>
              <p className="text-sm font-medium" style={{ color: "#475569" }}>No unassigned devices found</p>
              <p className="text-xs mt-1" style={{ color: "#334155" }}>Make sure your device is powered on and connected.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1" style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(34,211,238,0.2) transparent" }}>
              <AnimatePresence>
                {available.map((d, i) => {
                  const online = isAlive(d.lastSeen);
                  return (
                    <motion.div
                      key={d.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className="flex items-center justify-between rounded-2xl px-4 py-3 border"
                      style={{
                        background: "rgba(15,23,42,0.7)",
                        borderColor: online ? "rgba(34,211,238,0.18)" : "rgba(51,65,85,0.3)",
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PulseRing alive={online} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate" style={{ color: "#e2e8f0" }}>{d.name}</p>
                          <p className="text-[11px] mt-0.5 font-mono truncate" style={{ color: "#475569" }}>
                            {d.id} · {online ? <span style={{ color: "#22d3ee" }}>Online</span> : `${formatLastSeen(d.lastSeen)}`}
                          </p>
                        </div>
                      </div>
                      <motion.button
                        onClick={() => linkDevice(d.id)}
                        disabled={linking === d.id}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="ml-3 shrink-0 text-xs px-3.5 py-1.5 rounded-xl font-semibold"
                        style={{ background: "linear-gradient(135deg, #0891b2, #2563eb)", color: "#fff", opacity: linking === d.id ? 0.5 : 1 }}
                      >
                        {linking === d.id ? "…" : "Link"}
                      </motion.button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Stat Tile ────────────────────────────────────────────────────────────────

function StatTile({ label, val, color, unit, index }: { label: string; val: number | string; color: string; unit?: string; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.05, duration: 0.4 }}
      className="flex flex-col items-center justify-center py-4 px-3 rounded-2xl relative overflow-hidden"
      style={{ background: "rgba(10,18,36,0.6)", border: "1px solid rgba(255,255,255,0.04)" }}
    >
      <div className="absolute inset-0 pointer-events-none" style={{
        background: `radial-gradient(ellipse 70% 50% at 50% 120%, ${color}0d, transparent)`
      }} />
      <p className="text-[10px] uppercase tracking-widest mb-1.5 font-medium" style={{ color: "#334155" }}>{label}</p>
      <p className="text-xl font-bold tabular-nums leading-none flex items-baseline gap-0.5" style={{ color, fontFamily: "'Space Mono', monospace" }}>
        {typeof val === "number" ? <AnimatedNumber value={val} color={color} /> : <span style={{ color }}>{val}</span>}
        {unit && <span className="text-[11px] font-normal ml-0.5" style={{ color: "#334155" }}>{unit}</span>}
      </p>
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function VitalsPage() {
  const { data: session } = authClient.useSession();
  const patientId = session?.user?.id ?? "";

  const [devices, setDevices] = useState<Device[]>([]);
  const [configDevice, setConfigDevice] = useState<Device | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const vitalsUnsubs = useRef<Record<string, () => void>>({});

  useEffect(() => {
    if (!patientId) return;

    const devicesRef = ref(db, "devices");
    const unsub = onValue(devicesRef, (snap) => {
      const val = snap.val() ?? {};

      const myDevices: Device[] = Object.entries(val)
        .filter(([, d]: [string, any]) => d.patientId === patientId)
        .map(([id, d]: [string, any]) => ({
          id,
          name: d.name ?? id,
          nickname: d.nickname ?? d.name ?? id,
          status: d.status ?? "unassigned",
          lastSeen: d.lastSeen ?? 0,
        }));

      setDevices((prev) => {
        const prevMap = new Map(prev.map((d) => [d.id, d]));
        return myDevices.map((dev) => {
          const existing = prevMap.get(dev.id);
          if (!existing) return dev;
          return { ...existing, ...dev, vitals: existing.vitals };
        });
      });

      myDevices.forEach((dev) => {
        if (vitalsUnsubs.current[dev.id]) return;
        const vRef = ref(db, `vitals/${patientId}/${dev.id}`);
        const vUnsub = onValue(vRef, (vSnap) => {
          const v = vSnap.val();
          if (!v) return;
          setDevices((prev) =>
            prev.map((d) =>
              d.id === dev.id
                ? { ...d, vitals: { heartRate: v.heartRate, spo2: v.spo2, timestamp: v.timestamp } }
                : d,
            ),
          );
        });
        vitalsUnsubs.current[dev.id] = vUnsub;
      });

      const currentIds = new Set(myDevices.map((d) => d.id));
      Object.keys(vitalsUnsubs.current).forEach((id) => {
        if (!currentIds.has(id)) {
          vitalsUnsubs.current[id]();
          delete vitalsUnsubs.current[id];
        }
      });
    });

    return () => {
      unsub();
      Object.values(vitalsUnsubs.current).forEach((fn) => fn());
      vitalsUnsubs.current = {};
    };
  }, [patientId]);

  const onlineCount = devices.filter((d) => isAlive(d.lastSeen)).length;
  const devicesWithHR = devices.filter((d) => d.vitals?.heartRate);
  const devicesWithSpo2 = devices.filter((d) => d.vitals?.spo2);
  const avgHR = devicesWithHR.length ? Math.round(devicesWithHR.reduce((a, d) => a + d.vitals!.heartRate, 0) / devicesWithHR.length) : 0;
  const avgSpo2 = devicesWithSpo2.length ? Math.round(devicesWithSpo2.reduce((a, d) => a + d.vitals!.spo2, 0) / devicesWithSpo2.length) : 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Space+Mono:wght@400;700&display=swap');
        * { font-family: 'DM Sans', sans-serif; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(34,211,238,0.2); border-radius: 4px; }
      `}</style>

      <AppBackground>
        <div className="min-h-screen px-4 sm:px-6 py-10 max-w-5xl mx-auto">

          {/* ── Header ── */}
          <motion.div
            className="flex items-start justify-between mb-8 flex-wrap gap-4"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-8 h-8 rounded-2xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(8,145,178,0.3), rgba(37,99,235,0.3))", border: "1px solid rgba(34,211,238,0.2)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2"><path d="M3 12h3l3-9 3 18 3-9h3" /></svg>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: "#e2e8f0", letterSpacing: "-0.02em" }}>
                  My Vitals
                </h1>
              </div>
              <p className="text-sm pl-11" style={{ color: "#334155" }}>
                {devices.length === 0
                  ? "No devices linked yet"
                  : `${onlineCount} of ${devices.length} device${devices.length !== 1 ? "s" : ""} online`}
              </p>
            </div>

            <motion.button
              onClick={() => setShowAddModal(true)}
              whileHover={{ scale: 1.03, boxShadow: "0 6px 24px rgba(8,145,178,0.4)" }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold"
              style={{ background: "linear-gradient(135deg, #0891b2, #2563eb)", color: "#fff", boxShadow: "0 4px 16px rgba(8,145,178,0.25)" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14" /></svg>
              Add Device
            </motion.button>
          </motion.div>

          {/* ── Summary Strip ── */}
          <AnimatePresence>
            {devices.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.4 }}
                className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8 rounded-3xl p-3 border"
                style={{
                  background: "rgba(8,15,30,0.7)",
                  borderColor: "rgba(34,211,238,0.08)",
                  backdropFilter: "blur(20px)",
                  boxShadow: "inset 0 1px 0 rgba(34,211,238,0.05)",
                }}
              >
                <StatTile label="Devices" val={devices.length} color="#94a3b8" index={0} />
                <StatTile label="Online" val={onlineCount} color="#22d3ee" index={1} />
                <StatTile label="Avg HR" val={avgHR || "—"} color="#f43f5e" unit="bpm" index={2} />
                <StatTile label="Avg SpO₂" val={avgSpo2 || "—"} color="#22d3ee" unit="%" index={3} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Device Grid ── */}
          <AnimatePresence mode="wait">
            {devices.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="rounded-3xl py-20 text-center border"
                style={{
                  background: "rgba(8,15,30,0.5)",
                  borderColor: "rgba(51,65,85,0.25)",
                  borderStyle: "dashed",
                  backdropFilter: "blur(12px)",
                }}
              >
                <motion.div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 border"
                  style={{ background: "rgba(34,211,238,0.05)", borderColor: "rgba(34,211,238,0.15)" }}
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.5">
                    <path d="M3 12h3l3-9 3 18 3-9h3" />
                  </svg>
                </motion.div>
                <p className="text-base font-semibold" style={{ color: "#64748b" }}>No devices linked</p>
                <p className="text-sm mt-1.5 mb-7" style={{ color: "#334155" }}>Power on your device and link it to start monitoring vitals.</p>
                <motion.button
                  onClick={() => setShowAddModal(true)}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="px-6 py-2.5 rounded-2xl text-sm font-semibold"
                  style={{ background: "linear-gradient(135deg, #0891b2, #2563eb)", color: "#fff" }}
                >
                  + Link Your First Device
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="grid"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                <AnimatePresence>
                  {devices.map((device, i) => (
                    <DeviceCard key={device.id} device={device} onConfigure={setConfigDevice} index={i} />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </AppBackground>

      <AnimatePresence>
        {configDevice && (
          <ConfigureModal device={configDevice} patientId={patientId} onClose={() => setConfigDevice(null)} />
        )}
        {showAddModal && (
          <AddDeviceModal patientId={patientId} onClose={() => setShowAddModal(false)} />
        )}
      </AnimatePresence>
    </>
  );
}