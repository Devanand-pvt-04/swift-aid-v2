import { getSession } from "@/lib/getSession";
import { redirect } from "next/navigation";
import Navbar from "@/components/NavBar";

export default async function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session || session.user.role !== "doctor") {
    redirect("/");
  }

  return (
    <>
      <Navbar role="doctor" />
      <div className="p-6">{children}</div>
    </>
  );
}
