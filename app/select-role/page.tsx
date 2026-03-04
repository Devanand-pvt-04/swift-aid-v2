"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import AppBackground from "@/components/AppBackground";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Stethoscope } from "lucide-react";

export default function SelectRolePage() {
  const router = useRouter();
  const [selected, setSelected] = useState<"patient" | "doctor" | null>(null);
  const [loading, setLoading] = useState(false);

  async function setRole() {
    if (!selected) return;

    setLoading(true);

    await authClient.updateUser({
      // @ts-ignore
      role: selected,
    });

    router.push(`/${selected}`);
  }

  return (
    <AppBackground>
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
        
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center space-y-4 mb-12"
        >
          <h1 className="text-3xl sm:text-5xl font-bold text-white">
            Choose Your Role
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto">
            Tell us how you'll be using the platform so we can personalize
            your experience.
          </p>
        </motion.div>

        {/* Role Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 w-full max-w-4xl">
          
          {/* Patient Card */}
          <motion.div
            whileHover={{ y: -6 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card
              onClick={() => setSelected("patient")}
              className={`cursor-pointer p-8 rounded-2xl backdrop-blur-xl border transition-all duration-300
              ${
                selected === "patient"
                  ? "border-cyan-400 bg-white/10 shadow-[0_0_40px_rgba(34,211,238,0.3)]"
                  : "border-white/10 bg-white/5 hover:border-cyan-400/40"
              }`}
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 rounded-full bg-cyan-500/20">
                  <User className="text-cyan-400" size={32} />
                </div>

                <h2 className="text-xl font-semibold text-white">
                  Patient
                </h2>

                <p className="text-slate-400 text-sm">
                  Book appointments, access medical records, and connect
                  with your healthcare providers.
                </p>
              </div>
            </Card>
          </motion.div>

          {/* Doctor Card */}
          <motion.div
            whileHover={{ y: -6 }}
            whileTap={{ scale: 0.98 }}
          >
            <Card
              onClick={() => setSelected("doctor")}
              className={`cursor-pointer p-8 rounded-2xl backdrop-blur-xl border transition-all duration-300
              ${
                selected === "doctor"
                  ? "border-cyan-400 bg-white/10 shadow-[0_0_40px_rgba(34,211,238,0.3)]"
                  : "border-white/10 bg-white/5 hover:border-cyan-400/40"
              }`}
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-4 rounded-full bg-cyan-500/20">
                  <Stethoscope className="text-cyan-400" size={32} />
                </div>

                <h2 className="text-xl font-semibold text-white">
                  Doctor
                </h2>

                <p className="text-slate-400 text-sm">
                  Manage patients, schedules, and medical records with
                  advanced administrative tools.
                </p>
              </div>
            </Card>
          </motion.div>
        </div>

        {/* Continue Button */}
        <div className="mt-12 w-full max-w-md">
          <Button
            disabled={!selected || loading}
            onClick={setRole}
            className="w-full h-12 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90"
          >
            {loading
              ? "Setting up your account..."
              : selected
              ? `Continue as ${selected}`
              : "Select a role to continue"}
          </Button>
        </div>
      </div>
    </AppBackground>
  );
}