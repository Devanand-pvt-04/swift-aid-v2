import { getSession } from "@/lib/getSession";
import { redirect } from "next/navigation";
import PatientRoom from "./PatientRoom";

export default async function PatientCallPage() {
  const session = await getSession();

  if (!session || session.user.role !== "patient") {
    redirect("/");
  }

  return <PatientRoom patientId={session.user.id} />;
}
