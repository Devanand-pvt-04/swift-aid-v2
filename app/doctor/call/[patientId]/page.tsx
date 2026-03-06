"use client";

import { useEffect, useRef, useState, FormEvent, use } from "react";
import { useRouter } from "next/navigation";
import { socket } from "@/lib/socket";
import { motion, AnimatePresence } from "framer-motion";

import { ChatPanel } from "@/components/ChatPanel";
import { ControlsBar } from "@/components/ControlsBar";
import { VideoArea } from "@/components/VideoArea";

// ─── Types ────────────────────────────────────────────────────────────────────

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

// ─── UI-only sub-components ───────────────────────────────────────────────────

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
      <motion.span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ background: "#22d3ee" }}
        animate={{ opacity: [1, 0.3, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />
      {message}
    </motion.div>
  );
}

function ChatToast({
  data,
  onOpen,
  onDismiss,
}: {
  data: { sender: string; text: string };
  onOpen: () => void;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 8000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ type: "spring", damping: 24, stiffness: 300 }}
      className="max-w-[260px] rounded-2xl overflow-hidden"
      style={{
        background: "rgba(6,12,24,0.95)",
        border: "1px solid rgba(34,211,238,0.18)",
        backdropFilter: "blur(20px)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
      }}
    >
      {/* top glimmer */}
      <div className="h-px" style={{ background: "linear-gradient(90deg,transparent,rgba(34,211,238,0.55),transparent)" }} />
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
      <div className="px-4 py-3">
        <p className="text-xs leading-relaxed mb-3" style={{ color: "#94a3b8" }}>
          {data.text.length > 80 ? `${data.text.slice(0, 80)}…` : data.text}
        </p>
        <motion.button
          onClick={onOpen}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="w-full py-1.5 rounded-xl text-xs font-bold"
          style={{ background: "linear-gradient(135deg,rgba(8,145,178,0.18),rgba(37,99,235,0.18))", border: "1px solid rgba(34,211,238,0.2)", color: "#22d3ee" }}
        >
          Reply →
        </motion.button>
      </div>
    </motion.div>
  );
}

/** Animated signal bars — UI only, no logic */
function SignalBars({ active }: { active: boolean }) {
  return (
    <div className="flex items-end gap-[3px]">
      {[4, 7, 10, 13].map((h, i) => (
        <motion.div
          key={i}
          className="w-[3px] rounded-sm"
          style={{ height: h, background: active && i < 3 ? "#22d3ee" : (active ? "rgba(34,211,238,0.25)" : "#1e293b") }}
          animate={active ? { opacity: [0.6, 1, 0.6] } : {}}
          transition={{ duration: 1.6, delay: i * 0.18, repeat: Infinity }}
        />
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function DoctorCallRoom({ params }: PageProps) {
  const router = useRouter();
  const { patientId } = use(params);

  // ── All original refs (unchanged) ────────────────────────────────────────────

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

  // ── All original state (unchanged) ──────────────────────────────────────────

  const [streamActive, setStreamActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const isChatOpenRef = useRef(isChatOpen);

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

  // ── UI-only state ─────────────────────────────────────────────────────────────

  const [callDuration, setCallDuration] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (hasRemoteUser && !timerRef.current) {
      timerRef.current = setInterval(() => setCallDuration((d) => d + 1), 1000);
    }
    if (!hasRemoteUser && timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
      setCallDuration(0);
    }
  }, [hasRemoteUser]);

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };

  // ══════════════════════════════════════════════════════════════════════════════
  // ALL ORIGINAL LOGIC — COMPLETELY UNCHANGED
  // ══════════════════════════════════════════════════════════════════════════════

  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) setHasUnreadChat(false);
  }, [isChatOpen]);

  useEffect(() => {
    if (localVideoRef.current && localVideoRef.current.srcObject !== localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    if (remoteVideoRef.current && remoteVideoRef.current.srcObject !== remoteStreamRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
    if (localScreenVideoRef.current && localScreenVideoRef.current.srcObject !== localScreenStreamRef.current) {
      localScreenVideoRef.current.srcObject = localScreenStreamRef.current;
    }
    if (remoteScreenVideoRef.current && remoteScreenVideoRef.current.srcObject !== remoteScreenStreamRef.current) {
      remoteScreenVideoRef.current.srcObject = remoteScreenStreamRef.current;
    }
  });

  useEffect(() => {
    socket.on("user-joined", async () => {
      setNotification("Patient has joined the room.");
      setTimeout(() => setNotification(null), 4000);
      await createOffer();
    });

    socket.on("offer", async (offer: RTCSessionDescriptionInit) => await createAnswer(offer));

    socket.on("answer", async (answer: RTCSessionDescriptionInit) => {
      if (peerConnectionRef.current) {
        try { await peerConnectionRef.current.setRemoteDescription(answer); } catch (e) {}
      }
    });

    socket.on("ice-candidate", async (candidate: RTCIceCandidateInit) => {
      if (peerConnectionRef.current) {
        try { await peerConnectionRef.current.addIceCandidate(candidate); } catch (e) {}
      }
    });

    socket.on("chat-message", (data: { message: string; id: string }) => {
      setChatMessages((prev) => {
        const isDuplicate = prev.some((msg) => msg.id === data.id);
        if (isDuplicate) return prev;
        return [...prev, { sender: "remote", text: data.message, id: data.id }];
      });

      if (!isChatOpenRef.current) {
        setHasUnreadChat(true);
        setChatNotification({ sender: "Patient", text: data.message });
        setTimeout(() => setChatNotification(null), 8000);
      }
    });

    socket.on("mute-status", (mutedState: boolean) => setIsRemoteMuted(mutedState));

    socket.on("user-left", () => {
      setNotification("Patient has disconnected.");
      setTimeout(() => setNotification(null), 4000);

      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      if (remoteScreenVideoRef.current) remoteScreenVideoRef.current.srcObject = null;

      setHasRemoteUser(false);
      setIsRemoteScreenSharing(false);
      setIsRemoteMuted(false);
      remoteStreamRef.current = null;
      remoteScreenStreamRef.current = null;
      setActiveMainId("local");

      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }

      if (localStreamRef.current) {
        setupPeerConnection(localStreamRef.current);
      }
    });

    return () => {
      socket.off("user-joined");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
      socket.off("chat-message");
      socket.off("mute-status");
      socket.off("user-left");
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: true,
      });
      localStreamRef.current = stream;
      setupPeerConnection(stream);
      socket.emit("join-room", patientId);
      setStreamActive(true);
    } catch (error) {
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = fallbackStream;
        setupPeerConnection(fallbackStream);
        socket.emit("join-room", patientId);
        setStreamActive(true);
      } catch (fallbackError) {}
    }
  };

  const setupPeerConnection = (stream: MediaStream) => {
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
      if (event.candidate) {
        socket.emit("ice-candidate", { roomId: patientId, candidate: event.candidate });
      }
    };
  };

  const createOffer = async () => {
    if (!peerConnectionRef.current) return;
    const offer = await peerConnectionRef.current.createOffer();
    await peerConnectionRef.current.setLocalDescription(offer);
    socket.emit("offer", { roomId: patientId, offer });
  };

  const createAnswer = async (offer: RTCSessionDescriptionInit) => {
    if (!peerConnectionRef.current) return;
    await peerConnectionRef.current.setRemoteDescription(offer);
    const answer = await peerConnectionRef.current.createAnswer();
    await peerConnectionRef.current.setLocalDescription(answer);
    socket.emit("answer", { roomId: patientId, answer });
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
        socket.emit("mute-status", { roomId: patientId, isMuted: !audioTrack.enabled });
      }
    }
  };

  const toggleCamera = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCameraOff(!videoTrack.enabled);
      }
    }
  };

  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];
        screenTrack.onended = () => stopScreenShare();

        if (peerConnectionRef.current) {
          screenSenderRef.current = peerConnectionRef.current.addTrack(screenTrack, screenStream);
          await createOffer();
        }

        localScreenStreamRef.current = screenStream;
        setIsScreenSharing(true);
        setActiveMainId("localScreen");
      } catch (error) {}
    } else {
      stopScreenShare();
    }
  };

  const stopScreenShare = async () => {
    if (screenSenderRef.current && peerConnectionRef.current) {
      peerConnectionRef.current.removeTrack(screenSenderRef.current);
      screenSenderRef.current = null;
      await createOffer();
    }
    if (localScreenStreamRef.current) {
      localScreenStreamRef.current.getTracks().forEach((t) => t.stop());
      localScreenStreamRef.current = null;
    }
    if (localScreenVideoRef.current) localScreenVideoRef.current.srcObject = null;
    setIsScreenSharing(false);
    setActiveMainId(hasRemoteUser ? "remote" : "local");
  };

  const sendMessage = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const messageId = Date.now() + Math.random().toString(36).substring(7);
    socket.emit("chat-message", { roomId: patientId, message: chatInput, id: messageId });
    setChatMessages((prev) => [...prev, { sender: "me", text: chatInput, id: messageId }]);
    setChatInput("");
  };

  const leaveCall = () => {
    socket.emit("leave-room", patientId);

    if (localStreamRef.current) localStreamRef.current.getTracks().forEach((t) => t.stop());
    if (localScreenStreamRef.current) localScreenStreamRef.current.getTracks().forEach((t) => t.stop());
    if (peerConnectionRef.current) peerConnectionRef.current.close();

    setStreamActive(false);
    setIsMuted(false);
    setIsCameraOff(false);
    setIsScreenSharing(false);
    setIsRemoteScreenSharing(false);
    setChatMessages([]);
    setHasRemoteUser(false);
    setActiveMainId("local");
    setIsChatOpen(false);

    localStreamRef.current = null;
    remoteStreamRef.current = null;
    localScreenStreamRef.current = null;
    remoteScreenStreamRef.current = null;
    screenSenderRef.current = null;
  };

  const streamsConfig: StreamConfig[] = [
    { id: "local", active: streamActive, ref: localVideoRef, isMirror: true, isMuted, label: "You" },
    { id: "remote", active: hasRemoteUser, ref: remoteVideoRef, isMirror: false, isMuted: isRemoteMuted, label: "Patient" },
    { id: "localScreen", active: isScreenSharing, ref: localScreenVideoRef, isMirror: false, isMuted: false, label: "Your Screen" },
    { id: "remoteScreen", active: isRemoteScreenSharing, ref: remoteScreenVideoRef, isMirror: false, isMuted: false, label: "Patient Screen" },
  ];

  const activeStreams = streamsConfig.filter((s) => s.active);

  useEffect(() => {
    if (streamActive && !activeStreams.find((s) => s.id === activeMainId)) {
      if (isRemoteScreenSharing) setActiveMainId("remoteScreen");
      else if (isScreenSharing) setActiveMainId("localScreen");
      else if (hasRemoteUser) setActiveMainId("remote");
      else setActiveMainId("local");
    }
  }, [activeStreams.length, activeMainId, hasRemoteUser, isScreenSharing, isRemoteScreenSharing, streamActive]);

  // ══════════════════════════════════════════════════════════════════════════════
  // UI
  // ══════════════════════════════════════════════════════════════════════════════

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Syne:wght@600;700&family=Space+Mono:wght@400;700&display=swap');
        * { font-family: 'DM Sans', sans-serif; }
      `}</style>

      {/*
        ─────────────────────────────────────────────────────────────────
        CRITICAL: This outer div uses the EXACT same structure as the
        working version. h-[calc(100vh-130px)] + relative + flex-col.
        VideoArea is ALWAYS mounted — never inside AnimatePresence.
        The pre-call lobby is an absolute overlay ON TOP of VideoArea,
        not a replacement for it. This is what keeps video working.
        ─────────────────────────────────────────────────────────────────
      */}
      <div
        className="relative h-[calc(100vh-130px)] w-full flex flex-col overflow-hidden"
        style={{ background: "#03080f" }}
      >
        {/* Background grid */}
        <div
          className="absolute inset-0 opacity-[0.025] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(34,211,238,1) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,1) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        {/* Corner ambient glows */}
        <div className="absolute pointer-events-none" style={{ top: -80, left: -60, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle,rgba(8,145,178,0.07) 0%,transparent 70%)", filter: "blur(32px)" }} />
        <div className="absolute pointer-events-none" style={{ bottom: -60, right: -60, width: 280, height: 280, borderRadius: "50%", background: "radial-gradient(circle,rgba(37,99,235,0.06) 0%,transparent 70%)", filter: "blur(28px)" }} />

        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative z-20 flex items-center justify-between px-5 py-3 shrink-0"
          style={{
            background: "rgba(6,12,24,0.85)",
            borderBottom: "1px solid rgba(34,211,238,0.08)",
            backdropFilter: "blur(20px)",
          }}
        >
          {/* Left — brand + patient context */}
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
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] uppercase tracking-widest" style={{ color: "#334155" }}>Patient</span>
                <span className="text-[11px] font-mono" style={{ color: "#475569" }}>{patientId}</span>
              </div>
            </div>
          </div>

          {/* Center — live badge + signal + connection */}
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

            <div className="hidden sm:flex items-center gap-2">
              <SignalBars active={streamActive} />
              <span
                className="text-[11px] uppercase tracking-widest transition-colors duration-500"
                style={{ color: streamActive ? "#22d3ee" : "#334155" }}
              >
                {streamActive ? "Live" : "Idle"}
              </span>
            </div>
          </div>

          {/* Right — participant count + end call */}
          <div className="flex items-center gap-2">
            <AnimatePresence>
              {streamActive && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl"
                  style={{ background: "rgba(34,211,238,0.06)", border: "1px solid rgba(34,211,238,0.12)" }}
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                  </svg>
                  <span className="text-[11px] font-bold" style={{ color: "#22d3ee", fontFamily: "'Space Mono', monospace" }}>
                    {activeStreams.filter(s => s.id === "local" || s.id === "remote").length}/2
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {streamActive && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={leaveCall}
                  whileHover={{ scale: 1.04, boxShadow: "0 4px 20px rgba(239,68,68,0.25)" }}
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
          </div>
        </motion.div>

        {/* ── Main content ── */}
        {/*
          VideoArea is ALWAYS rendered here — same as the working version.
          The pre-call lobby is an absolute overlay with pointer-events-auto
          that sits on top and fades away when streamActive becomes true.
          VideoArea DOM nodes are never unmounted so srcObject refs stay valid.
        */}
        <div className="flex-1 flex overflow-hidden relative">

          {/* Always-mounted video area */}
          <VideoArea
            streamActive={streamActive}
            activeStreams={activeStreams}
            activeMainId={activeMainId}
            setActiveMainId={setActiveMainId}
            startCamera={startCamera}
          />

          {/* Pre-call lobby — absolute overlay, fades out when stream starts */}
          <AnimatePresence>
            {!streamActive && (
              <motion.div
                key="lobby"
                className="absolute inset-0 z-10 flex flex-col items-center justify-center"
                style={{ background: "rgba(3,8,15,0.97)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                {/* Lobby grid */}
                <div className="absolute inset-0 opacity-[0.03]" style={{
                  backgroundImage: "linear-gradient(rgba(34,211,238,1) 1px,transparent 1px),linear-gradient(90deg,rgba(34,211,238,1) 1px,transparent 1px)",
                  backgroundSize: "60px 60px",
                }} />

                {/* Corner brackets */}
                {(["top-8 left-8 border-t border-l", "top-8 right-8 border-t border-r",
                   "bottom-8 left-8 border-b border-l", "bottom-8 right-8 border-b border-r"] as const)
                  .map((cls, i) => (
                    <motion.div key={i}
                      className={`absolute w-7 h-7 ${cls}`}
                      style={{ borderColor: "rgba(34,211,238,0.18)" }}
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.07 + 0.2 }}
                    />
                  ))}

                {/* Orb */}
                <motion.div
                  className="absolute rounded-full pointer-events-none"
                  style={{ width: 480, height: 480, background: "radial-gradient(circle,rgba(8,145,178,0.1) 0%,transparent 70%)", filter: "blur(44px)" }}
                  animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.9, 0.5] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                />

                <div className="relative text-center px-8 max-w-md">
                  {/* Patient chip */}
                  <motion.div
                    initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl mb-8"
                    style={{ background: "rgba(34,211,238,0.06)", border: "1px solid rgba(34,211,238,0.14)" }}
                  >
                    <motion.span className="w-1.5 h-1.5 rounded-full" style={{ background: "#22d3ee" }}
                      animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
                    <span className="text-[10px] font-mono uppercase tracking-widest" style={{ color: "#22d3ee" }}>
                      Patient · {patientId}
                    </span>
                  </motion.div>

                  {/* Floating icon */}
                  <motion.div
                    className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 relative"
                    style={{ background: "rgba(8,145,178,0.08)", border: "1px solid rgba(34,211,238,0.16)", boxShadow: "0 0 64px rgba(8,145,178,0.1)" }}
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <motion.div
                      className="absolute inset-0 rounded-3xl"
                      style={{ border: "1px dashed rgba(34,211,238,0.14)" }}
                      animate={{ rotate: 360 }}
                      transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
                    />
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.5">
                      <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.3.3 0 1 0 .3.3"/>
                      <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/>
                      <circle cx="20" cy="10" r="2"/>
                    </svg>
                  </motion.div>

                  <motion.h2
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}
                    className="text-[1.6rem] font-bold mb-2 leading-tight"
                    style={{ color: "#f1f5f9", fontFamily: "'Syne', sans-serif", letterSpacing: "-0.025em" }}
                  >
                    Start Consultation
                  </motion.h2>
                  <motion.p
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.36 }}
                    className="text-sm mb-8 leading-relaxed"
                    style={{ color: "#475569" }}
                  >
                    Enable your camera and microphone to begin.<br />Your patient will be notified when you join.
                  </motion.p>

                  <motion.button
                    onClick={startCamera}
                    whileHover={{ scale: 1.05, boxShadow: "0 20px 56px rgba(8,145,178,0.45)" }}
                    whileTap={{ scale: 0.97 }}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.42 }}
                    className="inline-flex items-center gap-3 px-9 py-4 rounded-2xl text-sm font-bold text-white mb-9"
                    style={{ background: "linear-gradient(135deg,#0891b2,#1d4ed8)", boxShadow: "0 4px 24px rgba(8,145,178,0.32)" }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="12" r="10"/>
                      <polygon points="10,8 16,12 10,16" fill="currentColor" stroke="none"/>
                    </svg>
                    Begin Consultation
                  </motion.button>

                  <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.52 }}
                    className="flex items-center justify-center gap-8"
                  >
                    {[{ icon: "🔒", label: "E2E Encrypted" }, { icon: "🎙", label: "HD Audio" }, { icon: "📹", label: "1080p" }]
                      .map((b) => (
                        <div key={b.label} className="text-center">
                          <span className="text-sm">{b.icon}</span>
                          <p className="text-[10px] mt-1 uppercase tracking-widest" style={{ color: "#1e293b" }}>{b.label}</p>
                        </div>
                      ))}
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat panel — animated slide-in */}
          <AnimatePresence>
            {streamActive && isChatOpen && (
              <motion.div
                key="chat"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 320, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", damping: 28, stiffness: 280 }}
                className="overflow-hidden shrink-0 flex flex-col"
                style={{
                  background: "rgba(6,12,24,0.92)",
                  borderLeft: "1px solid rgba(34,211,238,0.1)",
                  backdropFilter: "blur(20px)",
                }}
              >
                {/* Chat header */}
                <div className="px-4 py-3 flex items-center gap-2 shrink-0"
                  style={{ borderBottom: "1px solid rgba(34,211,238,0.07)" }}>
                  <div className="w-5 h-5 rounded-lg flex items-center justify-center"
                    style={{ background: "rgba(34,211,238,0.09)", border: "1px solid rgba(34,211,238,0.16)" }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2.5">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                  </div>
                  <span className="text-xs font-bold flex-1" style={{ color: "#475569", fontFamily: "'Syne',sans-serif" }}>Chat</span>
                  {chatMessages.length > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-lg font-mono"
                      style={{ background: "rgba(34,211,238,0.1)", color: "#22d3ee" }}>
                      {chatMessages.length}
                    </span>
                  )}
                </div>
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
                boxShadow: "0 -4px 24px rgba(0,0,0,0.4)",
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
                leaveCall={leaveCall}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── System toast ── */}
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 pointer-events-none">
          <AnimatePresence>
            {notification && (
              <Toast key="notif" message={notification} onDone={() => setNotification(null)} />
            )}
          </AnimatePresence>
        </div>

        {/* ── Chat toast ── */}
        <div className="absolute bottom-24 right-4 z-30 flex flex-col items-end gap-2 pointer-events-none">
          <AnimatePresence>
            {chatNotification && !isChatOpen && (
              <div className="pointer-events-auto">
                <ChatToast
                  key="chat-notif"
                  data={chatNotification}
                  onOpen={() => { setIsChatOpen(true); setChatNotification(null); }}
                  onDismiss={() => setChatNotification(null)}
                />
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}