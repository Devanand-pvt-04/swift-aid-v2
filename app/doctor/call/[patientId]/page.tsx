"use client";

import { useEffect, useRef, useState, FormEvent, use } from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";

import { ChatPanel } from "@/components/ChatPanel";
import { ControlsBar } from "@/components/ControlsBar";
import { VideoArea } from "@/components/VideoArea";

// Types
export type StreamType = "local" | "remote" | "localScreen" | "remoteScreen";
export interface ChatMessage {
  sender: string;
  text: string;
  id: string; // Add this line
}
export interface StreamConfig {
  id: StreamType;
  active: boolean;
  ref: React.RefObject<HTMLVideoElement | null>;
  isMirror: boolean;
  isMuted: boolean;
  label: string;
}

const socket: Socket = io("http://localhost:3001");

const configuration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

interface PageProps {
  params: Promise<{ patientId: string }>;
}

export default function DoctorCallRoom({ params }: PageProps) {
  const router = useRouter();
  const { patientId } = use(params);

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
  const [chatNotification, setChatNotification] = useState<{
    sender: string;
    text: string;
  } | null>(null);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);

  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) setHasUnreadChat(false);
  }, [isChatOpen]);

  useEffect(() => {
    if (
      localVideoRef.current &&
      localVideoRef.current.srcObject !== localStreamRef.current
    ) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    if (
      remoteVideoRef.current &&
      remoteVideoRef.current.srcObject !== remoteStreamRef.current
    ) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
    if (
      localScreenVideoRef.current &&
      localScreenVideoRef.current.srcObject !== localScreenStreamRef.current
    ) {
      localScreenVideoRef.current.srcObject = localScreenStreamRef.current;
    }
    if (
      remoteScreenVideoRef.current &&
      remoteScreenVideoRef.current.srcObject !== remoteScreenStreamRef.current
    ) {
      remoteScreenVideoRef.current.srcObject = remoteScreenStreamRef.current;
    }
  });

  useEffect(() => {
    socket.on("user-joined", async () => {
      setNotification("Patient has joined the room.");
      setTimeout(() => setNotification(null), 4000);
      await createOffer();
    });

    socket.on(
      "offer",
      async (offer: RTCSessionDescriptionInit) => await createAnswer(offer),
    );

    socket.on("answer", async (answer: RTCSessionDescriptionInit) => {
      if (peerConnectionRef.current) {
        try {
          await peerConnectionRef.current.setRemoteDescription(answer);
        } catch (e) {}
      }
    });

    socket.on("ice-candidate", async (candidate: RTCIceCandidateInit) => {
      if (peerConnectionRef.current) {
        try {
          await peerConnectionRef.current.addIceCandidate(candidate);
        } catch (e) {}
      }
    });

    socket.on("chat-message", (data: { message: string; id: string }) => {
      // ONLY add if the message ID isn't already in our list
      setChatMessages((prev) => {
        const isDuplicate = prev.some((msg) => msg.id === data.id);
        if (isDuplicate) return prev;

        return [
          ...prev,
          {
            sender: "remote",
            text: data.message,
            id: data.id,
          },
        ];
      });

      if (!isChatOpenRef.current) {
        setHasUnreadChat(true);
        setChatNotification({ sender: "Remote User", text: data.message });
        setTimeout(() => setChatNotification(null), 8000);
      }
    });

    socket.on("mute-status", (mutedState: boolean) =>
      setIsRemoteMuted(mutedState),
    );

    socket.on("user-left", () => {
      setNotification("Patient has disconnected.");
      setTimeout(() => setNotification(null), 4000);

      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      if (remoteScreenVideoRef.current)
        remoteScreenVideoRef.current.srcObject = null;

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
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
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
          if (remoteScreenVideoRef.current)
            remoteScreenVideoRef.current.srcObject = null;
          setActiveMainId("remote");
        };
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", {
          roomId: patientId,
          candidate: event.candidate,
        });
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
        socket.emit("mute-status", {
          roomId: patientId,
          isMuted: !audioTrack.enabled,
        });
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
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
        });
        const screenTrack = screenStream.getVideoTracks()[0];

        screenTrack.onended = () => stopScreenShare();

        if (peerConnectionRef.current) {
          screenSenderRef.current = peerConnectionRef.current.addTrack(
            screenTrack,
            screenStream,
          );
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
    if (localScreenVideoRef.current)
      localScreenVideoRef.current.srcObject = null;

    setIsScreenSharing(false);
    setActiveMainId(hasRemoteUser ? "remote" : "local");
  };

  const sendMessage = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    // Create a unique ID for this message
    const messageId = Date.now() + Math.random().toString(36).substring(7);
    const messageData = {
      roomId: patientId,
      message: chatInput,
      id: messageId, // Add ID
    };

    socket.emit("chat-message", messageData);

    // Add locally as "me"
    setChatMessages((prev) => [
      ...prev,
      {
        sender: "me",
        text: chatInput,
        id: messageId, // Store ID to prevent duplicates
      },
    ]);

    setChatInput("");
  };

  const leaveCall = () => {
    socket.emit("leave-room", patientId);

    if (localStreamRef.current)
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    if (localScreenStreamRef.current)
      localScreenStreamRef.current.getTracks().forEach((t) => t.stop());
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
    {
      id: "local",
      active: streamActive,
      ref: localVideoRef,
      isMirror: true,
      isMuted: isMuted,
      label: "You",
    },
    {
      id: "remote",
      active: hasRemoteUser,
      ref: remoteVideoRef,
      isMirror: false,
      isMuted: isRemoteMuted,
      label: "Patient",
    },
    {
      id: "localScreen",
      active: isScreenSharing,
      ref: localScreenVideoRef,
      isMirror: false,
      isMuted: false,
      label: "Your Screen",
    },
    {
      id: "remoteScreen",
      active: isRemoteScreenSharing,
      ref: remoteScreenVideoRef,
      isMirror: false,
      isMuted: false,
      label: "Patient Screen",
    },
  ];

  const activeStreams = streamsConfig.filter((s) => s.active);

  useEffect(() => {
    if (streamActive && !activeStreams.find((s) => s.id === activeMainId)) {
      if (isRemoteScreenSharing) setActiveMainId("remoteScreen");
      else if (isScreenSharing) setActiveMainId("localScreen");
      else if (hasRemoteUser) setActiveMainId("remote");
      else setActiveMainId("local");
    }
  }, [
    activeStreams.length,
    activeMainId,
    hasRemoteUser,
    isScreenSharing,
    isRemoteScreenSharing,
    streamActive,
  ]);

  return (
    // UPDATED: Used h-[calc(100vh-130px)] to prevent scrolling, added rounded-xl
    <div className="relative h-[calc(100vh-130px)] w-full flex flex-col bg-gray-900 text-white rounded-xl overflow-hidden shadow-2xl">
      {/* UPDATED: Center-top notification, moved down a bit and styled elegantly */}
      {notification && (
        <div className="absolute top-6 left-1/2 transform -translate-x-1/2 bg-gray-800/95 backdrop-blur-sm border border-gray-600 text-gray-100 px-6 py-3 rounded-full shadow-2xl z-50 flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
          <span className="font-medium text-sm tracking-wide">
            {notification}
          </span>
        </div>
      )}

      {/* UPDATED: Chat notification moved lower into the controls bar area */}
      {/* UPDATED: One space between labels and matching grey theme */}
      {chatNotification && (
        <div className="absolute bottom-24 right-1/2 translate-x-1/2 md:translate-x-0 md:right-8 bg-gray-900/95 backdrop-blur-md border border-gray-700 text-gray-100 px-5 py-4 rounded-xl shadow-2xl z-50 flex items-center gap-4 min-w-[300px] animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex-1 overflow-hidden">
            <div className="flex items-center gap-2 mb-1">
              {/* Grouped for 'one space' look */}
              <span className="font-bold text-[10px] uppercase tracking-wider text-cyan-400">
                New Message
              </span>
              <span className="text-[10px] text-gray-500 font-medium">
                from {chatNotification.sender}
              </span>
            </div>
            <p className="text-sm text-gray-200 truncate pr-2">
              {chatNotification.text}
            </p>
          </div>
          <button
            onClick={() => {
              setIsChatOpen(true);
              setChatNotification(null);
            }}
            className="text-xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors bg-cyan-400/10 px-3 py-1.5 rounded-lg border border-cyan-400/20"
          >
            Reply
          </button>
        </div>
      )}
      {/* Header bar */}
      <div className="flex justify-between items-center p-4 bg-gray-800 border-b border-gray-700">
        <h1 className="text-xl font-bold tracking-tight">Consultation Room</h1>
        <span className="bg-gray-700 px-3 py-1 rounded-md text-gray-300 text-xs font-mono">
          ID: {patientId}
        </span>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        <VideoArea
          streamActive={streamActive}
          activeStreams={activeStreams}
          activeMainId={activeMainId}
          setActiveMainId={setActiveMainId}
          startCamera={startCamera}
        />

        {streamActive && isChatOpen && (
          <ChatPanel
            chatMessages={chatMessages}
            chatInput={chatInput}
            setChatInput={setChatInput}
            sendMessage={sendMessage}
            closeChat={() => setIsChatOpen(false)}
          />
        )}
      </div>

      {streamActive && (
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
      )}
    </div>
  );
}
