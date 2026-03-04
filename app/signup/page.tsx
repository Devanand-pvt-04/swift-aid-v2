"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppBackground from "@/components/AppBackground";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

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

    const { error } = await authClient.signUp.email({
      name,
      email,
      password,
      // @ts-ignore
      role,
    });

    setLoading(false);

    if (error) {
      setError((error as any).message);
      return;
    }

    router.push(`/${role}`);
  }

  async function handleGoogleSignup() {
    setLoading(true);
    await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
    });
  }

  return (
    <AppBackground>
      <div className="flex items-center justify-center min-h-screen px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          <Card className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
            <CardContent className="p-8 space-y-6">
              {/* Heading */}
              <div className="text-center space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                  Create Account
                </h1>
                <p className="text-slate-400 text-sm">
                  Join the healthcare platform today
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="bg-white/5 border-white/10 focus-visible:ring-cyan-500"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-white/5 border-white/10 focus-visible:ring-cyan-500"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="bg-white/5 border-white/10 focus-visible:ring-cyan-500"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Select Role</Label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger className="bg-white/5 border-white/10 focus:ring-cyan-500">
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="patient">Patient</SelectItem>
                      <SelectItem value="doctor">Doctor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {error && (
                  <p className="text-red-400 text-sm text-center">{error}</p>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 rounded-2xl"
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </Button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-4">
                <Separator className="flex-1 bg-white/10" />
                <span className="text-xs text-slate-400">OR</span>
                <Separator className="flex-1 bg-white/10" />
              </div>

              {/* Google Button */}
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleSignup}
                disabled={loading}
                className="w-full h-11 bg-white text-black border border-gray-300 
             hover:bg-gray-100 hover:shadow-md 
             rounded-md transition-all duration-200"
              >
                <div className="flex items-center justify-center gap-3 hover:cursor-pointer">
                  {/* Google Logo */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="w-5 h-5"
                  >
                    <path
                      fill="#FFC107"
                      d="M43.611 20.083h-1.611V20H24v8h11.303C33.933 32.91 29.41 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.843 1.154 7.96 3.04l5.657-5.657C33.994 6.053 29.27 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.651-.389-3.917z"
                    />
                    <path
                      fill="#FF3D00"
                      d="M6.306 14.691l6.571 4.819C14.655 16.108 18.961 14 24 14c3.059 0 5.843 1.154 7.96 3.04l5.657-5.657C33.994 6.053 29.27 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
                    />
                    <path
                      fill="#4CAF50"
                      d="M24 44c5.338 0 10.24-2.041 13.937-5.377l-6.437-5.295C29.497 34.829 26.869 36 24 36c-5.389 0-9.902-3.063-11.65-7.53l-6.522 5.03C9.113 39.556 16.005 44 24 44z"
                    />
                    <path
                      fill="#1976D2"
                      d="M43.611 20.083h-1.611V20H24v8h11.303c-1.054 2.997-3.106 5.47-5.803 6.928l.003-.002 6.437 5.295C39.91 36.32 44 30.664 44 24c0-1.341-.138-2.651-.389-3.917z"
                    />
                  </svg>

                  <span className="text-sm font-medium">
                    {loading ? "Redirecting..." : "Continue with Google"}
                  </span>
                </div>
              </Button>

              {/* Switch Link */}
              <p className="text-sm text-center text-slate-400">
                Already have an account?{" "}
                <Link href="/login" className="text-cyan-400 hover:underline">
                  Login
                </Link>
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AppBackground>
  );
}
