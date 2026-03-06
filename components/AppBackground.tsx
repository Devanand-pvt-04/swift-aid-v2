"use client";

import { motion } from "framer-motion";

export default function AppBackground({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden text-white" style={{ background: "#03080f" }}>

      {/* Deep base gradient */}
      <div className="absolute inset-0" style={{
        background: "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(8,145,178,0.18) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 80%, rgba(37,99,235,0.1) 0%, transparent 50%)"
      }} />

      {/* Precision grid */}
      <div className="absolute inset-0 opacity-[0.035]" style={{
        backgroundImage: `
          linear-gradient(rgba(34,211,238,1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(34,211,238,1) 1px, transparent 1px)
        `,
        backgroundSize: "60px 60px"
      }} />

      {/* Finer grid overlay */}
      <div className="absolute inset-0 opacity-[0.018]" style={{
        backgroundImage: `
          linear-gradient(rgba(34,211,238,1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(34,211,238,1) 1px, transparent 1px)
        `,
        backgroundSize: "15px 15px"
      }} />

      {/* Animated orb — top left */}
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 600, height: 600, top: -200, left: -150,
          background: "radial-gradient(circle, rgba(8,145,178,0.12) 0%, transparent 70%)",
          filter: "blur(40px)"
        }}
        animate={{ x: [0, 30, 0], y: [0, 20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Animated orb — bottom right */}
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: 500, height: 500, bottom: -150, right: -100,
          background: "radial-gradient(circle, rgba(37,99,235,0.1) 0%, transparent 70%)",
          filter: "blur(50px)"
        }}
        animate={{ x: [0, -20, 0], y: [0, -30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Scan line effect */}
      <motion.div
        className="absolute inset-x-0 pointer-events-none"
        style={{
          height: 1,
          background: "linear-gradient(90deg, transparent, rgba(34,211,238,0.15), transparent)",
        }}
        animate={{ top: ["-2%", "102%"] }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear", repeatDelay: 4 }}
      />

      {/* Noise texture overlay */}
      <div className="absolute inset-0 opacity-[0.025] pointer-events-none" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        backgroundSize: "150px 150px"
      }} />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="relative z-10"
      >
        {children}
      </motion.div>
    </div>
  );
}