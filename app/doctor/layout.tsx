import Navbar from "@/components/NavBar";

export default async function DoctorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    /**
     * Root shell — full-viewport, dark base, no scroll on the shell itself.
     * All scrolling happens inside <main> or inside individual page children.
     *
     * The fixed background effects (grid + orb) live here so every page
     * inherits them automatically without needing to add them individually.
     */
    <div
      className="flex flex-col min-h-screen overflow-hidden"
      style={{ background: "#03080f", fontFamily: "'DM Sans', sans-serif" }}
    >
      {/* ── Persistent background effects ── */}

      {/* Precision grid — extremely subtle, 60px major */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(34,211,238,1) 1px, transparent 1px), " +
            "linear-gradient(90deg, rgba(34,211,238,1) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          opacity: 0.018,
          zIndex: 0,
        }}
      />

      {/* Minor grid — 15px sub-grid */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(34,211,238,1) 1px, transparent 1px), " +
            "linear-gradient(90deg, rgba(34,211,238,1) 1px, transparent 1px)",
          backgroundSize: "15px 15px",
          opacity: 0.008,
          zIndex: 0,
        }}
      />

      {/* Top-right ambient orb */}
      <div
        className="fixed pointer-events-none"
        style={{
          top: -160,
          right: -120,
          width: 560,
          height: 560,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(8,145,178,0.08) 0%, transparent 70%)",
          filter: "blur(48px)",
          zIndex: 0,
        }}
      />

      {/* Bottom-left ambient orb */}
      <div
        className="fixed pointer-events-none"
        style={{
          bottom: -120,
          left: -80,
          width: 400,
          height: 400,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(37,99,235,0.06) 0%, transparent 70%)",
          filter: "blur(40px)",
          zIndex: 0,
        }}
      />

      {/* ── Navbar ── */}
      <div className="relative z-10 shrink-0">
        <Navbar role="doctor" />
      </div>

      {/**
       * Main content area.
       *
       * Grows to fill remaining height. overflow-y-auto here means
       * regular pages scroll naturally inside this region.
       *
       * FULL-BLEED PAGES (e.g. call rooms):
       *   Use  className="h-[calc(100vh-56px)]"  on the page root and
       *   overflow-hidden to prevent the main area from scrolling.
       *   The 56px offset matches the Navbar h-14 (3.5rem = 56px).
       *
       * REGULAR PAGES:
       *   Children receive a centred padded container automatically.
       *   Max-width 1280px, responsive horizontal padding,
       *   generous vertical padding for breathing room.
       */}
      <main className="relative z-10 flex-1 flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}