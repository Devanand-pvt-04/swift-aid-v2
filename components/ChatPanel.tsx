"use client";

import React, { FormEvent } from "react";
import type { ChatMessage } from "./types";
import { XIcon } from "./Icons";

interface ChatPanelProps {
  chatMessages: ChatMessage[];
  chatInput: string;
  setChatInput: (val: string) => void;
  sendMessage: (e: FormEvent) => void;
  closeChat: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  chatMessages,
  chatInput,
  setChatInput,
  sendMessage,
  closeChat,
}) => {
  return (
    <div className="chat-panel !bg-[#1e1f21] !border-[#3c4043] flex flex-col w-80 md:w-96 shadow-2xl h-full transition-all border-l">
      {/* Header */}
      <div className="chat-header !bg-[#202124] !border-[#3c4043] !py-4 !px-5 flex justify-between items-center border-b">
        <span className="font-bold text-xs tracking-[0.15em] uppercase text-gray-400">
          In-call Messages
        </span>
        <button
          onClick={closeChat}
          className="text-gray-500 hover:text-white transition-colors p-1.5 hover:bg-white/10 rounded-full"
        >
          <XIcon />
        </button>
      </div>

      {/* Messages area */}
      <div className="chat-messages !bg-[#1e1f21] flex-1 overflow-y-auto p-4 flex flex-col gap-4 custom-scrollbar">
        {chatMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-600 text-[11px] text-center px-8 italic leading-relaxed">
            Messages are private to the call and are deleted when it ends.
          </div>
        ) : (
          chatMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${msg.sender === "me" ? "items-end" : "items-start"}`}
            >
              <div
                className={`message-bubble !max-w-[85%] !px-4 !py-2.5 !text-sm !shadow-sm transition-all ${
                  msg.sender === "me"
                    ? "!bg-blue-600 !text-white !rounded-2xl !rounded-tr-none"
                    : "!bg-[#3c4043] !text-gray-100 !rounded-2xl !rounded-tl-none"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input section */}
      <form
        onSubmit={sendMessage}
        className="p-4 !bg-[#202124] !border-t !border-[#3c4043]"
      >
        <div className="relative flex items-center gap-2 bg-[#3c4043] rounded-2xl px-4 py-1.5 border border-transparent focus-within:border-blue-500/50 transition-all group">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Send a message..."
            className="flex-1 bg-transparent border-none outline-none text-white text-sm py-2 placeholder:text-gray-500"
          />
          <button
            type="submit"
            disabled={!chatInput.trim()}
            className="text-blue-400 hover:text-blue-300 disabled:text-gray-600 font-bold text-sm px-2 transition-colors uppercase tracking-wider"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
};
