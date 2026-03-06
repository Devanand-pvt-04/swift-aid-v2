"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { authClient } from "@/lib/auth-client";
import { roleNavigation } from "@/lib/navigation";
import Link from "next/link";

interface NavbarProps {
  role: "patient" | "doctor" | "admin";
}

const ACCENT: Record<string, string> = {
  patient: "#22d3ee",
  doctor:  "#60a5fa",
  admin:   "#a78bfa",
};

const ROLE_ICON: Record<string, React.ReactNode> = {
  patient: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  doctor: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.3.3 0 1 0 .3.3"/>
      <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4"/>
      <circle cx="20" cy="10" r="2"/>
    </svg>
  ),
  admin: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
    </svg>
  ),
};

export default function Navbar({ role }: NavbarProps) {
  const router   = useRouter();
  const pathname = usePathname();
  const [open,     setOpen]     = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const links  = (roleNavigation[role] ?? []) as { href: string; name: string }[];
  const accent = ACCENT[role] ?? "#22d3ee";

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 6);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const isActive = (href: string) =>
    pathname === href ||
    (href !== `/${role}` && pathname.startsWith(href.replace(/s$/, "")));

  async function handleLogout() {
    await authClient.signOut();
    router.push("/");
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Syne:wght@600;700;800&display=swap');
      `}</style>

      <nav
        className="sticky top-0 z-50 transition-all duration-300"
        style={{
          fontFamily: "'DM Sans', sans-serif",
          background: scrolled ? "rgba(3,8,15,0.97)" : "rgba(3,8,15,0.78)",
          borderBottom: `1px solid rgba(255,255,255,${scrolled ? "0.07" : "0.04"})`,
          backdropFilter: "blur(28px)",
          boxShadow: scrolled ? `0 6px 48px rgba(0,0,0,0.6), 0 1px 0 ${accent}14` : "none",
        }}
      >
        {/* Animated top accent line */}
        <motion.div
          className="absolute top-0 left-0 h-px pointer-events-none"
          style={{ background: `linear-gradient(90deg, transparent 0%, ${accent}70 50%, transparent 100%)` }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-6">

          {/* Logo */}
          <Link href={`/${role}`} className="flex items-center gap-2.5 shrink-0 group">
            <motion.div
              className="w-7 h-7 rounded-[10px] flex items-center justify-center"
              style={{
                background: `linear-gradient(135deg, ${accent}28, rgba(37,99,235,0.32))`,
                border: `1px solid ${accent}38`,
              }}
              whileHover={{ scale: 1.1, rotate: 8 }}
              transition={{ type: "spring", damping: 14 }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.2">
                <path d="M3 12h3l3-9 3 18 3-9h3"/>
              </svg>
            </motion.div>
            <span
              className="text-sm font-bold tracking-wide hidden sm:block"
              style={{
                fontFamily: "'Syne', sans-serif",
                background: `linear-gradient(135deg, #e2e8f0 20%, ${accent}aa)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Swift Aid
            </span>
          </Link>

          {/* Desktop nav links — centred */}
          <div className="hidden md:flex items-center gap-0.5 flex-1 justify-center">
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="relative px-4 py-2 rounded-xl text-sm transition-colors duration-150 group"
                  style={{ fontWeight: active ? 600 : 500, color: active ? accent : "#4b5563" }}
                >
                  {active && (
                    <motion.span
                      layoutId="desk-pill"
                      className="absolute inset-0 rounded-xl"
                      style={{ background: `${accent}0e`, border: `1px solid ${accent}22` }}
                      transition={{ type: "spring", damping: 22, stiffness: 280 }}
                    />
                  )}
                  <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                    style={{ background: "rgba(255,255,255,0.025)" }}
                  />
                  <span className="relative">{link.name}</span>
                </Link>
              );
            })}
          </div>

          {/* Desktop right */}
          <div className="hidden md:flex items-center gap-2 ml-auto shrink-0">
            {/* Role badge */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest"
              style={{ background: `${accent}0d`, border: `1px solid ${accent}22`, color: accent }}
            >
              {ROLE_ICON[role]}
              {role}
            </div>

            {/* Sign out */}
            <motion.button
              onClick={handleLogout}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-semibold"
              style={{
                background: "rgba(239,68,68,0.07)",
                border: "1px solid rgba(239,68,68,0.18)",
                color: "#f87171",
              }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Sign out
            </motion.button>
          </div>

          {/* Mobile hamburger */}
          <div className="md:hidden ml-auto">
            <motion.button
              onClick={() => setOpen(!open)}
              whileTap={{ scale: 0.88 }}
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: open ? `${accent}12` : "rgba(255,255,255,0.04)",
                border: `1px solid ${open ? `${accent}30` : "rgba(255,255,255,0.07)"}`,
                color: open ? accent : "#6b7280",
              }}
              aria-label="Toggle menu"
            >
              <AnimatePresence mode="wait" initial={false}>
                {open ? (
                  <motion.svg key="x"
                    initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.13 }}
                    width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  >
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </motion.svg>
                ) : (
                  <motion.svg key="m"
                    initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.13 }}
                    width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  >
                    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/>
                    <line x1="3" y1="18" x2="21" y2="18"/>
                  </motion.svg>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </nav>

      {/* ── Mobile slide-over drawer ── */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="bd"
              className="fixed inset-0 z-40 md:hidden"
              style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
            />

            <motion.aside
              key="drawer"
              className="fixed top-0 right-0 bottom-0 z-50 w-72 flex flex-col md:hidden"
              style={{
                background: "rgba(3,8,15,0.99)",
                borderLeft: `1px solid ${accent}12`,
                backdropFilter: "blur(36px)",
                fontFamily: "'DM Sans', sans-serif",
              }}
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 260 }}
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between px-5 h-14 shrink-0"
                style={{ borderBottom: `1px solid ${accent}0e` }}>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{ background: `linear-gradient(135deg,${accent}28,rgba(37,99,235,0.32))`, border: `1px solid ${accent}35` }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2.2">
                      <path d="M3 12h3l3-9 3 18 3-9h3"/>
                    </svg>
                  </div>
                  <span className="text-sm font-bold" style={{ fontFamily: "'Syne', sans-serif", color: "#e2e8f0" }}>
                    Swift Aid
                  </span>
                </div>
                <motion.button onClick={() => setOpen(false)} whileTap={{ scale: 0.88 }}
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(255,255,255,0.04)", color: "#4b5563" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </motion.button>
              </div>

              {/* Role chip */}
              <div className="px-5 pt-5 pb-4">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest"
                  style={{ background: `${accent}0d`, border: `1px solid ${accent}20`, color: accent }}>
                  {ROLE_ICON[role]}
                  {role} Portal
                </div>
              </div>

              {/* Links */}
              <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto pb-4">
                {links.map((link, i) => {
                  const active = isActive(link.href);
                  return (
                    <motion.div key={link.href}
                      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 + 0.07 }}>
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-150"
                        style={{
                          background: active ? `${accent}0e` : "transparent",
                          border: `1px solid ${active ? `${accent}1e` : "transparent"}`,
                          color: active ? accent : "#6b7280",
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-150"
                          style={{ background: active ? accent : "#1f2937" }} />
                        {link.name}
                        {active && (
                          <span className="ml-auto text-[9px] font-bold uppercase tracking-widest"
                            style={{ color: `${accent}70` }}>now</span>
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </nav>

              {/* Sign out */}
              <div className="px-5 py-5 shrink-0" style={{ borderTop: `1px solid ${accent}0a` }}>
                <motion.button
                  onClick={handleLogout}
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold"
                  style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                  Sign out
                </motion.button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}