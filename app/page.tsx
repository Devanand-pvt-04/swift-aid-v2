import { redirect } from "next/navigation";
import { getSession } from "@/lib/getSession";
import Link from "next/link";
import AppBackground from "@/components/AppBackground";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default async function LandingPage() {
  const session = await getSession();

  if (session) {
    if (!session.user.role) {
      redirect("/select-role");
    }
    redirect(`/${session.user.role}`);
  }

  return (
    <AppBackground>
      <div className="flex flex-col items-center justify-center min-h-screen px-4 sm:px-6 py-16">
        
        {/* HERO SECTION */}
        <div className="max-w-4xl text-center space-y-6 sm:space-y-8">
          
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold leading-tight tracking-tight">
            Swift Aid - 
            <span className="block sm:inline bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              {" "}Remote Patient Monitoring and Assistance
            </span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl mx-auto">
            A secure and scalable portal connecting patients and doctors
            seamlessly. Manage appointments, records, and communication —
            all in one powerful platform.
          </p>

          {/* CTA BUTTONS */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6 w-full sm:w-auto">
            
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 text-white rounded-2xl shadow-lg"
            >
              <Link href="/signup">Get Started</Link>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full sm:w-auto border-slate-500 text-primary hover:bg-white/10 hover:text-white rounded-2xl"
            >
              <Link href="/login">Login</Link>
            </Button>

          </div>
        </div>

        {/* FEATURE CARD */}
        <div className="mt-14 sm:mt-20 w-full max-w-5xl px-2 sm:px-0">
          <Card className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-10 shadow-2xl">
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              
              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-2 text-cyan-400">
                  Secure
                </h3>
                <p className="text-slate-300 text-sm sm:text-base">
                  Built with enterprise-grade authentication and role-based
                  access control.
                </p>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-2 text-cyan-400">
                  Scalable
                </h3>
                <p className="text-slate-300 text-sm sm:text-base">
                  Powered by Next.js and MongoDB Atlas for high performance.
                </p>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-semibold mb-2 text-cyan-400">
                  Intuitive
                </h3>
                <p className="text-slate-300 text-sm sm:text-base">
                  Designed for seamless user experience across devices.
                </p>
              </div>

            </div>

          </Card>
        </div>
      </div>
    </AppBackground>
  );
}