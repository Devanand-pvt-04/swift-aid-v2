"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppBackground from "@/components/AppBackground";

// ── Shared field component ────────────────────────────────────────────────────

function Field({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  required,
}: {
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] uppercase tracking-[0.12em] font-semibold" style={{ color: "#334155" }}>
        {label}
      </label>
      <div className="relative">
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="w-full rounded-2xl px-4 py-3 text-sm outline-none transition-all duration-200"
          style={{
            background: focused ? "rgba(8,145,178,0.06)" : "rgba(15,23,42,0.7)",
            border: `1px solid ${focused ? "rgba(34,211,238,0.4)" : "rgba(51,65,85,0.5)"}`,
            color: "#e2e8f0",
            boxShadow: focused ? "0 0 0 3px rgba(34,211,238,0.06)" : "none",
            fontFamily: "'DM Sans', sans-serif",
          }}
        />
        <motion.div
          className="absolute bottom-0 left-4 right-4 h-px rounded-full"
          style={{ background: "rgba(34,211,238,0.5)" }}
          animate={{ scaleX: focused ? 1 : 0, opacity: focused ? 1 : 0 }}
          transition={{ duration: 0.2 }}
        />
      </div>
    </div>
  );
}

// ── Role Selector ─────────────────────────────────────────────────────────────

function RoleSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const roles = [
    {
      id: "patient",
      label: "Patient",
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
      desc: "Monitor your health remotely",
    },
    {
      id: "doctor",
      label: "Doctor",
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 12h3l3-9 3 18 3-9h3" />
        </svg>
      ),
      desc: "Manage and treat patients",
    },
  ];

  return (
    <div>
      <label className="block text-[11px] uppercase tracking-[0.12em] font-semibold mb-2" style={{ color: "#334155" }}>
        Role
      </label>
      <div className="grid grid-cols-2 gap-2">
        {roles.map((r) => {
          const active = value === r.id;
          return (
            <motion.button
              key={r.id}
              type="button"
              onClick={() => onChange(r.id)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="relative rounded-2xl px-4 py-3 text-left transition-all duration-200"
              style={{
                background: active ? "rgba(8,145,178,0.12)" : "rgba(15,23,42,0.7)",
                border: `1px solid ${active ? "rgba(34,211,238,0.4)" : "rgba(51,65,85,0.4)"}`,
                boxShadow: active ? "0 0 0 3px rgba(34,211,238,0.06)" : "none",
              }}
            >
              <div className="flex items-center gap-2 mb-1" style={{ color: active ? "#22d3ee" : "#64748b" }}>
                {r.icon}
                <span className="text-sm font-semibold" style={{ color: active ? "#e2e8f0" : "#64748b" }}>{r.label}</span>
              </div>
              <p className="text-[11px]" style={{ color: active ? "#64748b" : "#334155" }}>{r.desc}</p>
              {active && (
                <motion.div
                  layoutId="role-indicator"
                  className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full"
                  style={{ background: "#22d3ee" }}
                  transition={{ type: "spring", damping: 20, stiffness: 300 }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("patient");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await authClient.signUp.email({ name, email, password, // @ts-ignore
      role });
    setLoading(false);
    if (error) { setError((error as any).message); return; }
    router.push(`/${role}`);
  }

  async function handleGoogleSignup() {
    setLoading(true);
    await authClient.signIn.social({ provider: "google", callbackURL: "/" });
  }

  return (
    <AppBackground>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@600;700;800&display=swap'); * { font-family: 'DM Sans', sans-serif; }`}</style>

      <div className="flex items-center justify-center min-h-screen px-4 py-10">
        <div className="w-full max-w-md">

          {/* Brand mark */}
          <motion.div
            className="flex items-center justify-center gap-2.5 mb-8"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(8,145,178,0.4), rgba(37,99,235,0.4))", border: "1px solid rgba(34,211,238,0.25)" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" strokeWidth="2"><path d="M3 12h3l3-9 3 18 3-9h3" /></svg>
            </div>
            <span className="text-sm font-semibold tracking-widest uppercase" style={{ color: "#334155", fontFamily: "'Syne', sans-serif" }}>Swift Aid</span>
          </motion.div>

          {/* Card */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl p-8 border relative overflow-hidden"
            style={{
              background: "rgba(6,12,24,0.85)",
              borderColor: "rgba(34,211,238,0.12)",
              backdropFilter: "blur(30px)",
              boxShadow: "0 0 0 1px rgba(34,211,238,0.04) inset, 0 24px 80px rgba(0,0,0,0.6), 0 0 80px rgba(8,145,178,0.05)",
            }}
          >
            <div className="absolute top-0 left-12 right-12 h-px" style={{ background: "linear-gradient(90deg, transparent, rgba(34,211,238,0.4), transparent)" }} />

            {/* Heading */}
            <div className="text-center mb-7">
              <motion.h1
                className="text-3xl font-bold mb-2"
                style={{ color: "#f1f5f9", fontFamily: "'Syne', sans-serif", letterSpacing: "-0.02em" }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                Create account
              </motion.h1>
              <motion.p
                className="text-sm"
                style={{ color: "#475569" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.22 }}
              >
                Join the healthcare platform today
              </motion.p>
            </div>

            {/* Form */}
            <motion.form
              onSubmit={handleSignup}
              className="space-y-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.28 }}
            >
              <Field label="Full Name" placeholder="Jane Doe" value={name} onChange={setName} required />
              <Field label="Email" type="email" placeholder="you@example.com" value={email} onChange={setEmail} required />
              <Field label="Password" type="password" placeholder="••••••••" value={password} onChange={setPassword} required />
              <RoleSelector value={role} onChange={setRole} />

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="rounded-xl px-4 py-2.5 text-xs text-center"
                    style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ scale: 1.02, boxShadow: "0 8px 28px rgba(8,145,178,0.35)" }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-3 rounded-2xl text-sm font-semibold mt-2"
                style={{ background: "linear-gradient(135deg, #0891b2, #2563eb)", color: "#fff", opacity: loading ? 0.7 : 1 }}
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <motion.span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white inline-block"
                      animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} />
                    Creating Account…
                  </span>
                ) : "Create Account"}
              </motion.button>
            </motion.form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px" style={{ background: "rgba(51,65,85,0.5)" }} />
              <span className="text-[11px] uppercase tracking-widest" style={{ color: "#334155" }}>or</span>
              <div className="flex-1 h-px" style={{ background: "rgba(51,65,85,0.5)" }} />
            </div>

            {/* Google */}
            <motion.button
              type="button"
              onClick={handleGoogleSignup}
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-3"
              style={{ background: "rgba(255,255,255,0.97)", color: "#1e293b", boxShadow: "0 2px 8px rgba(0,0,0,0.3)" }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                <path fill="#FFC107" d="M43.611 20.083h-1.611V20H24v8h11.303C33.933 32.91 29.41 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.843 1.154 7.96 3.04l5.657-5.657C33.994 6.053 29.27 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.651-.389-3.917z" />
                <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 16.108 18.961 14 24 14c3.059 0 5.843 1.154 7.96 3.04l5.657-5.657C33.994 6.053 29.27 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
                <path fill="#4CAF50" d="M24 44c5.338 0 10.24-2.041 13.937-5.377l-6.437-5.295C29.497 34.829 26.869 36 24 36c-5.389 0-9.902-3.063-11.65-7.53l-6.522 5.03C9.113 39.556 16.005 44 24 44z" />
                <path fill="#1976D2" d="M43.611 20.083h-1.611V20H24v8h11.303c-1.054 2.997-3.106 5.47-5.803 6.928l.003-.002 6.437 5.295C39.91 36.32 44 30.664 44 24c0-1.341-.138-2.651-.389-3.917z" />
              </svg>
              {loading ? "Redirecting…" : "Continue with Google"}
            </motion.button>

            <p className="text-xs text-center mt-6" style={{ color: "#334155" }}>
              Already have an account?{" "}
              <Link href="/login" className="font-semibold" style={{ color: "#22d3ee" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#67e8f9")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#22d3ee")}
              >
                Sign in
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </AppBackground>
  );
}