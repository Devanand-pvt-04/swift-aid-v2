import { redirect } from "next/navigation";
import { getSession } from "@/lib/getSession";
import AppBackground from "@/components/AppBackground";

// We keep this as a server component — no framer-motion at top level.
// Client sub-components handle animation.

import LandingClient from "@/components/LandingClient";

export default async function LandingPage() {
  const session = await getSession();

  if (session) {
    if (!session.user.role) redirect("/select-role");
    redirect(`/${session.user.role}`);
  }

  return (
    <AppBackground>
      <LandingClient />
    </AppBackground>
  );
}