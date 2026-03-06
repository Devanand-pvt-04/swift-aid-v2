"use client";

import {
  useEffect,
  useRef,
  useState,
  FormEvent,
  use,
  useCallback,
  useMemo,
} from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";
import { motion, AnimatePresence } from "framer-motion";

import { ChatPanel } from "@/components/ChatPanel";
import { ControlsBar } from "@/components/ControlsBar";
import { VideoArea } from "@/components/VideoArea";

export type StreamType = "local" | "remote" | "localScreen" | "remoteScreen";

export interface ChatMessage {
  sender: string;
  text: string;
  id: string;
}

export interface StreamConfig {
  id: StreamType;
  active: boolean;
  ref: React.RefObject<HTMLVideoElement | null>;
  isMirror: boolean;
  isMuted: boolean;
  label: string;
}

const configuration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

interface PageProps {
  params: Promise<{ patientId: string }>;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 4000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.97 }}
      transition={{ type: "spring", damping: 22, stiffness: 280 }}
      className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium"
      style={{
        background: "rgba(6,12,24,0.92)",
        border: "1px solid rgba(34,211,238,0.25)",
        backdropFilter: "blur(20px)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(34,211,238,0.06) inset",
        color: "#e2e8f0",
      }}
    >
      <span className="w-2 h-2 rounded-full shrink-0 animate-pulse" style={{ background: "#22d3ee" }} />
      {message}
    </motion.div>
  );
}

function ChatToast({ data, onDone }: { data: { sender: string; text: string }; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 8000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ type: "spring", damping: 24, stiffness: 300 }}
      className="max-w-[240px] rounded-2xl overflow-hidden"
      style={{
        background: "rgba(6,12,24,0.95)",
        border: "1px solid rgba(34,211,238,0.18)",
        backdropFilter: "blur(20px)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
      }}
    >
      <div className="px-4 py-2 flex items-center gap-2 border-b" style={{ borderColor: "rgba(34,211,238,0.1)" }}>
        <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ background: "rgba(34,211,238,0.12)" }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "#22d3ee" }}>
          {data.sender}
        </span>
      </div>
      <p className="px-4 py-2.5 text-xs leading-relaxed" style={{ color: "#94a3b8" }}>
        {data.text.length > 80 ? `${data.text.slice(0, 80)}…` : data.text}
      </p>
    </motion.div>
  );
}

function LobbyScreen({ patientId, onStart }: { patientId: string; onStart: () => void }) {
  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      style={{ background: "rgba(3,8,15,0.97)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
    >
      {/* Grid */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
        backgroundImage: "linear-gradient(rgba(34,211,238,1) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,1) 1px, transparent 1px)",
        backgroundSize: "60px 60px",
      }} />

      {/* Orb */}
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{ width: 500, height: 500, background: "radial-gradient(circle, rgba(8,145,178,0.12) 0%, transparent 70%)", filter: "blur(40px)" }}
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative text-center px-6">
        {/* Patient chip */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl mb-8"
          style={{ background: "rgba(34,211,238,0.08)", border: "1px solid rgba(34,211,238,0.18)" }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#22d3ee" }} />
          <span className="text-[11px] font-mono uppercase tracking-widest" style={{ color: "#22d3ee" }}>
            Patient · {patientId}
          </span>
        </motion.div>

        {/* Icon */}
        <motion.div
          className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-7"
          style={{
            background: "rgba(8,145,178,0.1)",
            border: "1px solid rgba(34,211,238,0.2)",
            boxShadow: "0 0 60px rgba(8,145,178,0.12)",
          }}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Stethoscope-ish icon */}
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.5">
            <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.3.3 0 1 0 .3.3" />
            <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
            <circle cx="20" cy="10" r="2" />
          </svg>
        </motion.div>

        <h2 className="text-2xl font-bold mb-2" style={{ color: "#f1f5f9", fontFamily: "'Syne', sans-serif", letterSpacing: "-0.02em" }}>
          Start consultation
        </h2>
        <p className="text-sm mb-8 max-w-xs mx-auto" style={{ color: "#475569" }}>
          Enable your camera and microphone to begin the video consultation with your patient.
        </p>

        <motion.button
          onClick={onStart}
          whileHover={{ scale: 1.04, boxShadow: "0 12px 40px rgba(8,145,178,0.4)" }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center gap-3 px-8 py-3.5 rounded-2xl text-sm font-semibold text-white"
          style={{ background: "linear-gradient(135deg, #0891b2, #2563eb)", boxShadow: "0 4px 20px rgba(8,145,178,0.3)" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" />
            <polygon points="10,8 16,12 10,16" fill="currentColor" stroke="none" />
          </svg>
          Begin Consultation
        </motion.button>

        <div className="flex items-center justify-center gap-6 mt-10">
          {[
            { icon: "🔒", label: "End-to-end encrypted" },
            { icon: "🎙", label: "HD audio" },
            { icon: "📹", label: "1080p video" },
          ].map((b) => (
            <div key={b.label} className="text-center">
              <span className="text-base">{b.icon}</span>
              <p className="text-[10px] mt-1 uppercase tracking-widest" style={{ color: "#334155" }}>{b.label}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function DoctorCallRoom({ params }: PageProps) {
  const router = useRouter();
  const { patientId } = use(params);

  // ── Refs ─────────────────────────────────────────────────────────────────────

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localScreenVideoRef = useRef<HTMLVideoElement>(null);
  const remoteScreenVideoRef = useRef<HTMLVideoElement>(null);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const screenSenderRef = useRef<RTCRtpSender | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const localScreenStreamRef = useRef<MediaStream | null>(null);
  const remoteScreenStreamRef = useRef<MediaStream | null>(null);

  const isChatOpenRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // ── State ─────────────────────────────────────────────────────────────────────

  const [streamActive, setStreamActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRemoteScreenSharing, setIsRemoteScreenSharing] = useState(false);
  const [hasRemoteUser, setHasRemoteUser] = useState(false);
  const [isRemoteMuted, setIsRemoteMuted] = useState(false);
  const [activeMainId, setActiveMainId] = useState<StreamType>("local");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [notification, setNotification] = useState<string | null>(null);
  const [chatNotification, setChatNotification] = useState<{ sender: string; text: string } | null>(null);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  // ── Timer ─────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (hasRemoteUser && !timerRef.current) {
      timerRef.current = setInterval(() => setCallDuration((d) => d + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [hasRemoteUser]);

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };

  // ── Chat state tracking ───────────────────────────────────────────────────────

  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) setHasUnreadChat(false);
  }, [isChatOpen]);

  // ── Video src assignment ──────────────────────────────────────────────────────

  useEffect(() => {
    if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStreamRef.current;
    if (localScreenVideoRef.current) localScreenVideoRef.current.srcObject = localScreenStreamRef.current;
    if (remoteScreenVideoRef.current) remoteScreenVideoRef.current.srcObject = remoteScreenStreamRef.current;
  }, [streamActive, hasRemoteUser, isScreenSharing, isRemoteScreenSharing]);

  // ── Peer connection ───────────────────────────────────────────────────────────

  const setupPeerConnection = useCallback((stream: MediaStream) => {
    const pc = new RTCPeerConnection(configuration);
    peerConnectionRef.current = pc;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      if (!remoteStreamRef.current) {
        remoteStreamRef.current = event.streams[0];
        setHasRemoteUser(true);
        setActiveMainId("remote");
      } else if (event.streams[0].id !== remoteStreamRef.current.id) {
        remoteScreenStreamRef.current = event.streams[0];
        setIsRemoteScreenSharing(true);
        setActiveMainId("remoteScreen");
        event.streams[0].onremovetrack = () => {
          setIsRemoteScreenSharing(false);
          remoteScreenStreamRef.current = null;
          if (remoteScreenVideoRef.current) remoteScreenVideoRef.current.srcObject = null;
          setActiveMainId("remote");
        };
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) socket.emit("ice-candidate", { roomId: patientId, candidate: event.candidate });
    };
  }, [patientId]);

  // ── Offer / Answer ────────────────────────────────────────────────────────────

  const createOffer = useCallback(async () => {
    const pc = peerConnectionRef.current;
    if (!pc) return;
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit("offer", { roomId: patientId, offer });
  }, [patientId]);

  const createAnswer = useCallback(async (offer: RTCSessionDescriptionInit) => {
    const pc = peerConnectionRef.current;
    if (!pc) return;
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    socket.emit("answer", { roomId: patientId, answer });
  }, [patientId]);

  // ── Socket events ─────────────────────────────────────────────────────────────

  useEffect(() => {
    const handleUserJoined = async () => {
      setNotification("Patient has joined the consultation.");
      setTimeout(() => setNotification(null), 4000);
      await createOffer();
    };
    const handleOffer = async (offer: RTCSessionDescriptionInit) => await createAnswer(offer);
    const handleAnswer = async (answer: RTCSessionDescriptionInit) => {
      try { await peerConnectionRef.current?.setRemoteDescription(answer); } catch {}
    };
    const handleIce = async (candidate: RTCIceCandidateInit) => {
      try { await peerConnectionRef.current?.addIceCandidate(candidate); } catch {}
    };
    const handleChat = (data: { message: string; id: string }) => {
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev;
        return [...prev, { sender: "remote", text: data.message, id: data.id }];
      });
      if (!isChatOpenRef.current) {
        setHasUnreadChat(true);
        setChatNotification({ sender: "Patient", text: data.message });
        setTimeout(() => setChatNotification(null), 8000);
      }
    };
    const handleMute = (muted: boolean) => setIsRemoteMuted(muted);

    socket.on("user-joined", handleUserJoined);
    socket.on("offer", handleOffer);
    socket.on("answer", handleAnswer);
    socket.on("ice-candidate", handleIce);
    socket.on("chat-message", handleChat);
    socket.on("mute-status", handleMute);

    return () => {
      socket.off("user-joined", handleUserJoined);
      socket.off("offer", handleOffer);
      socket.off("answer", handleAnswer);
      socket.off("ice-candidate", handleIce);
      socket.off("chat-message", handleChat);
      socket.off("mute-status", handleMute);
    };
  }, [createOffer, createAnswer]);

  // ── Camera ────────────────────────────────────────────────────────────────────

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: true,
      });
      localStreamRef.current = stream;
      setupPeerConnection(stream);
      socket.emit("join-room", patientId);
      setStreamActive(true);
    } catch {
      const fallback = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = fallback;
      setupPeerConnection(fallback);
      socket.emit("join-room", patientId);
      setStreamActive(true);
    }
  }, [patientId, setupPeerConnection]);

  // ── Controls ──────────────────────────────────────────────────────────────────

  const toggleMic = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    const muted = !track.enabled;
    setIsMuted(muted);
    socket.emit("mute-status", { roomId: patientId, isMuted: muted });
  }, [patientId]);

  const toggleCamera = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsCameraOff(!track.enabled);
  }, []);

  // ── Screen share ──────────────────────────────────────────────────────────────

  const stopScreenShare = useCallback(async () => {
    const pc = peerConnectionRef.current;
    if (screenSenderRef.current && pc) {
      pc.removeTrack(screenSenderRef.current);
      screenSenderRef.current = null;
      await createOffer();
    }
    localScreenStreamRef.current?.getTracks().forEach((t) => t.stop());
    localScreenStreamRef.current = null;
    if (localScreenVideoRef.current) localScreenVideoRef.current.srcObject = null;
    setIsScreenSharing(false);
    setActiveMainId(hasRemoteUser ? "remote" : "local");
  }, [createOffer, hasRemoteUser]);

  const toggleScreenShare = useCallback(async () => {
    if (!isScreenSharing) {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = screenStream.getVideoTracks()[0];
      track.onended = stopScreenShare;
      const pc = peerConnectionRef.current;
      if (pc) {
        screenSenderRef.current = pc.addTrack(track, screenStream);
        await createOffer();
      }
      localScreenStreamRef.current = screenStream;
      setIsScreenSharing(true);
      setActiveMainId("localScreen");
    } else {
      stopScreenShare();
    }
  }, [isScreenSharing, stopScreenShare, createOffer]);

  // ── Chat ──────────────────────────────────────────────────────────────────────

  const sendMessage = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const id = Date.now() + Math.random().toString(36).substring(7);
    socket.emit("chat-message", { roomId: patientId, message: chatInput, id });
    setChatMessages((prev) => [...prev, { sender: "me", text: chatInput, id }]);
    setChatInput("");
  };

  // ── Streams config ────────────────────────────────────────────────────────────

  const streamsConfig: StreamConfig[] = useMemo(() => [
    { id: "local", active: streamActive, ref: localVideoRef, isMirror: true, isMuted, label: "You" },
    { id: "remote", active: hasRemoteUser, ref: remoteVideoRef, isMirror: false, isMuted: isRemoteMuted, label: "Patient" },
    { id: "localScreen", active: isScreenSharing, ref: localScreenVideoRef, isMirror: false, isMuted: false, label: "Your Screen" },
    { id: "remoteScreen", active: isRemoteScreenSharing, ref: remoteScreenVideoRef, isMirror: false, isMuted: false, label: "Patient Screen" },
  ], [streamActive, isMuted, hasRemoteUser, isRemoteMuted, isScreenSharing, isRemoteScreenSharing]);

  const activeStreams = useMemo(() => streamsConfig.filter((s) => s.active), [streamsConfig]);

  // Auto main video switch
  useEffect(() => {
    if (streamActive && !activeStreams.find((s) => s.id === activeMainId)) {
      if (isRemoteScreenSharing) setActiveMainId("remoteScreen");
      else if (isScreenSharing) setActiveMainId("localScreen");
      else if (hasRemoteUser) setActiveMainId("remote");
      else setActiveMainId("local");
    }
  }, [activeStreams, activeMainId, hasRemoteUser, isScreenSharing, isRemoteScreenSharing, streamActive]);

  // Cleanup
  useEffect(() => {
    return () => { peerConnectionRef.current?.close(); };
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Syne:wght@600;700&family=Space+Mono:wght@400;700&display=swap');
        * { font-family: 'DM Sans', sans-serif; }
      `}</style>

      {/*
        fixed inset-0 → full-viewport coverage, above the Navbar (z-40).
        To sit below the Navbar instead, swap inset-0 for:
        top-[80px] inset-x-0 bottom-0  (adjust 80px to your Navbar height)
      */}
      <div
        className="fixed inset-0 flex flex-col overflow-hidden"
        style={{ background: "#03080f", zIndex: 40 }}
      >
        {/* Subtle grid texture */}
        <div
          className="absolute inset-0 opacity-[0.025] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(34,211,238,1) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,1) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-20 flex items-center justify-between px-5 py-3 shrink-0"
          style={{
            background: "rgba(6,12,24,0.85)",
            borderBottom: "1px solid rgba(34,211,238,0.08)",
            backdropFilter: "blur(20px)",
          }}
        >
          {/* Brand + context */}
          <div className="flex items-center gap-3">
            <div
              className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: "linear-gradient(135deg, rgba(8,145,178,0.4), rgba(37,99,235,0.4))",
                border: "1px solid rgba(34,211,238,0.25)",
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2">
                <path d="M3 12h3l3-9 3 18 3-9h3" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-bold leading-none" style={{ color: "#e2e8f0", fontFamily: "'Syne', sans-serif" }}>
                Consultation Room
              </h1>
              {/* Patient ID pill */}
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] uppercase tracking-widest" style={{ color: "#334155" }}>Patient</span>
                <span className="text-[11px] font-mono" style={{ color: "#475569" }}>{patientId}</span>
              </div>
            </div>
          </div>

          {/* Live badge + status */}
          <div className="flex items-center gap-4">
            <AnimatePresence>
              {hasRemoteUser && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                  style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}
                >
                  <motion.span
                    className="w-2 h-2 rounded-full"
                    style={{ background: "#ef4444" }}
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  <span className="text-xs font-bold" style={{ color: "#f87171", fontFamily: "'Space Mono', monospace" }}>
                    LIVE · {formatDuration(callDuration)}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="hidden sm:flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full transition-colors duration-500"
                style={{ background: streamActive ? "#22d3ee" : "#334155" }}
              />
              <span
                className="text-[11px] uppercase tracking-widest transition-colors duration-500"
                style={{ color: streamActive ? "#22d3ee" : "#334155" }}
              >
                {streamActive ? "Connected" : "Idle"}
              </span>
            </div>
          </div>

          {/* End call */}
          <AnimatePresence>
            {streamActive && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => router.push("/")}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold"
                style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07C9.44 17.25 8 15.76 6.88 14" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
                <span className="hidden sm:inline">End Call</span>
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ── Content ── */}
        <div className="flex-1 flex overflow-hidden relative">
          <AnimatePresence mode="wait">
            {!streamActive ? (
              <LobbyScreen key="lobby" patientId={patientId} onStart={startCamera} />
            ) : (
              <motion.div
                key="call"
                className="flex-1 flex overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4 }}
              >
                {/* Video area */}
                <div className="flex-1 relative overflow-hidden">
                  <VideoArea
                    streamActive={streamActive}
                    activeStreams={activeStreams}
                    activeMainId={activeMainId}
                    setActiveMainId={setActiveMainId}
                    startCamera={startCamera}
                  />
                  {activeStreams.length > 1 && (
                    <div className="absolute bottom-24 left-3 z-10">
                      <span
                        className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-lg"
                        style={{ background: "rgba(6,12,24,0.8)", color: "#334155", border: "1px solid rgba(51,65,85,0.4)" }}
                      >
                        Participants
                      </span>
                    </div>
                  )}
                </div>

                {/* Chat panel */}
                <AnimatePresence>
                  {isChatOpen && (
                    <motion.div
                      key="chat"
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: 320, opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      transition={{ type: "spring", damping: 28, stiffness: 280 }}
                      className="overflow-hidden shrink-0"
                      style={{
                        background: "rgba(6,12,24,0.92)",
                        borderLeft: "1px solid rgba(34,211,238,0.1)",
                        backdropFilter: "blur(20px)",
                      }}
                    >
                      <ChatPanel
                        chatMessages={chatMessages}
                        chatInput={chatInput}
                        setChatInput={setChatInput}
                        sendMessage={sendMessage}
                        closeChat={() => setIsChatOpen(false)}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Controls bar ── */}
        <AnimatePresence>
          {streamActive && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
              className="relative z-20 shrink-0"
              style={{
                background: "rgba(6,12,24,0.9)",
                borderTop: "1px solid rgba(34,211,238,0.07)",
                backdropFilter: "blur(20px)",
              }}
            >
              <ControlsBar
                isMuted={isMuted}
                isCameraOff={isCameraOff}
                isScreenSharing={isScreenSharing}
                isChatOpen={isChatOpen}
                hasUnreadChat={hasUnreadChat}
                toggleMic={toggleMic}
                toggleCamera={toggleCamera}
                toggleScreenShare={toggleScreenShare}
                setIsChatOpen={setIsChatOpen}
                leaveCall={() => router.push("/")}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Toasts ── */}
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 pointer-events-none">
          <AnimatePresence>
            {notification && (
              <Toast key="notif" message={notification} onDone={() => setNotification(null)} />
            )}
          </AnimatePresence>
        </div>

        <div className="absolute bottom-24 right-4 z-30 flex flex-col items-end gap-2 pointer-events-none">
          <AnimatePresence>
            {chatNotification && !isChatOpen && (
              <ChatToast key="chat-notif" data={chatNotification} onDone={() => setChatNotification(null)} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}