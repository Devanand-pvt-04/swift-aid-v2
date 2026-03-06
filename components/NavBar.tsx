"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { roleNavigation } from "@/lib/navigation";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface NavbarProps {
  role: "patient" | "doctor" | "admin";
}

export default function Navbar({ role }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = roleNavigation[role];

  async function handleLogout() {
    await authClient.signOut();
    router.push("/");
  }

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/70 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link
          href={`/${role}`}
          className="text-lg font-semibold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent"
        >
          Health Portal
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          {links?.map((link: any) => {
            const isActive =
              pathname === link.href ||
              (link.href !== `/${role}` &&
                pathname.startsWith(link.href.replace(/s$/, "")));

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm transition-colors ${
                  isActive ? "text-cyan-400" : "text-slate-300 hover:text-white"
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </div>

        {/* Desktop Right Section */}
        <div className="hidden md:flex items-center gap-4">
          <Badge
            variant="outline"
            className="border-cyan-400 text-cyan-400 capitalize"
          >
            {role}
          </Badge>

          <Button
            size="sm"
            onClick={handleLogout}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 rounded-xl"
          >
            Logout
          </Button>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden text-slate-200"
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="md:hidden px-4 pb-4 space-y-4 bg-slate-950/95 border-t border-white/10"
          >
            {links?.map((link: any) => {
              const isActive =
                pathname === link.href ||
                (link.href !== `/${role}` &&
                  pathname.startsWith(link.href.replace(/s$/, "")));

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`block text-base py-2 ${
                    isActive
                      ? "text-cyan-400"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}

            <div className="pt-4 border-t border-white/10">
              <Button
                onClick={handleLogout}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 rounded-xl"
              >
                Logout
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
