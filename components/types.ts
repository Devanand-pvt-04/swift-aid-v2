import { RefObject } from "react";

export type StreamType = "local" | "remote" | "localScreen" | "remoteScreen";

export interface ChatMessage {
  sender: string;
  text: string;
  id: string; // Add this line
}

export interface StreamConfig {
  id: StreamType;
  active: boolean;
  ref: RefObject<HTMLVideoElement | null>;
  isMirror: boolean;
  isMuted: boolean;
  label: string;
}
