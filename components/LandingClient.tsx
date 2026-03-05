"use client";

import { motion, easeInOut } from "framer-motion";
import Link from "next/link";

const stagger = {
  animate: { transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeInOut } },
};

const features = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="1.8">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    title: "Secure",
    desc: "Enterprise-grade authentication with role-based access control and end-to-end encryption.",
    color: "#22d3ee",
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="1.8">
        <path d="M3 12h3l3-9 3 18 3-9h3" />
      </svg>
    ),
    title: "Real-time Vitals",
    desc: "Live heart rate and SpO₂ data from wearable devices, streamed with sub-second latency.",
    color: "#38bdf8",
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.8">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
    title: "Always On",
    desc: "Powered by Next.js edge runtime and Firebase Realtime Database for 99.9% uptime.",
    color: "#60a5fa",
  },
];

const stats = [
  { val: "< 1s", label: "Vitals latency" },
  { val: "99.9%", label: "Uptime" },
  { val: "256-bit", label: "Encryption" },
];

export default function LandingClient() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@600;700;800&display=swap');
        * { font-family: 'DM Sans', sans-serif; }
      `}</style>

      <div className="flex flex-col items-center justify-center min-h-screen px-4 sm:px-6 py-16 relative">

        {/* ── HERO ── */}
        <motion.div
          className="max-w-4xl text-center"
          variants={stagger}
          initial="initial"
          animate="animate"
        >
          {/* Badge */}
          <motion.div variants={fadeUp} className="flex justify-center mb-8">
            <span
              className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-1.5 rounded-full uppercase tracking-widest"
              style={{ background: "rgba(34,211,238,0.08)", border: "1px solid rgba(34,211,238,0.2)", color: "#22d3ee" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse inline-block" />
              Swift Aid
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            variants={fadeUp}
            className="text-4xl sm:text-6xl md:text-7xl font-bold leading-[1.06] tracking-tight mb-6"
            style={{ fontFamily: "'Syne', sans-serif", color: "#f1f5f9" }}
          >
            Healthcare that
            <br />
            <span style={{
              background: "linear-gradient(135deg, #22d3ee 0%, #38bdf8 40%, #60a5fa 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}>
              never sleeps.
            </span>
          </motion.h1>

          {/* Sub */}
          <motion.p
            variants={fadeUp}
            className="text-base sm:text-lg max-w-xl mx-auto mb-10 leading-relaxed"
            style={{ color: "#475569" }}
          >
            Connect patients and doctors through real-time vitals monitoring,
            intelligent alerts, and seamless care coordination — all in one
            secure platform.
          </motion.p>

          {/* CTAs */}
          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-3 justify-center mb-16">
            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-semibold text-white"
                style={{
                  background: "linear-gradient(135deg, #0891b2, #2563eb)",
                  boxShadow: "0 4px 20px rgba(8,145,178,0.3), 0 0 0 1px rgba(34,211,238,0.1)",
                }}
              >
                Get started free
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-semibold transition-colors"
                style={{
                  background: "rgba(15,23,42,0.7)",
                  border: "1px solid rgba(51,65,85,0.5)",
                  color: "#94a3b8",
                  backdropFilter: "blur(12px)",
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(34,211,238,0.3)"; (e.currentTarget as HTMLElement).style.color = "#e2e8f0"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(51,65,85,0.5)"; (e.currentTarget as HTMLElement).style.color = "#94a3b8"; }}
              >
                Sign in
              </Link>
            </motion.div>
          </motion.div>

          {/* Stats row */}
          <motion.div
            variants={fadeUp}
            className="flex items-center justify-center gap-8 mb-20 flex-wrap"
          >
            {stats.map((s, i) => (
              <div key={i} className="text-center">
                <p className="text-xl font-bold" style={{ color: "#e2e8f0", fontFamily: "'Syne', sans-serif" }}>{s.val}</p>
                <p className="text-xs mt-0.5 uppercase tracking-widest" style={{ color: "#334155" }}>{s.label}</p>
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* ── FEATURES ── */}
        <motion.div
          className="w-full max-w-5xl"
          variants={stagger}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true, margin: "-80px" }}
        >
          {/* Section label */}
          <motion.p
            variants={fadeUp}
            className="text-center text-[11px] uppercase tracking-[0.18em] font-semibold mb-8"
            style={{ color: "#334155" }}
          >
            Built for modern care teams
          </motion.p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {features.map((f, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="rounded-3xl p-6 relative overflow-hidden"
                style={{
                  background: "rgba(6,12,24,0.75)",
                  border: "1px solid rgba(34,211,238,0.08)",
                  backdropFilter: "blur(20px)",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                }}
              >
                {/* Corner glow */}
                <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full pointer-events-none" style={{
                  background: `radial-gradient(circle, ${f.color}15 0%, transparent 70%)`
                }} />

                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center mb-4"
                  style={{ background: `${f.color}12`, border: `1px solid ${f.color}22` }}
                >
                  {f.icon}
                </div>

                <h3 className="font-bold text-base mb-2" style={{ color: "#e2e8f0", fontFamily: "'Syne', sans-serif" }}>
                  {f.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "#475569" }}>{f.desc}</p>

                {/* Bottom accent */}
                <div className="absolute bottom-0 left-6 right-6 h-px" style={{
                  background: `linear-gradient(90deg, transparent, ${f.color}30, transparent)`
                }} />
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── BOTTOM CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mt-20 text-center"
        >
          <p className="text-2xl font-bold mb-3" style={{ color: "#e2e8f0", fontFamily: "'Syne', sans-serif" }}>
            Ready to monitor smarter?
          </p>
          <p className="text-sm mb-7" style={{ color: "#475569" }}>Join the platform connecting patients and clinicians in real time.</p>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #0891b2, #2563eb)", boxShadow: "0 4px 20px rgba(8,145,178,0.3)" }}
            >
              Create your account
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}