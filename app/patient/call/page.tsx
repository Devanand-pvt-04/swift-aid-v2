import { getSession } from "@/lib/getSession";
import { redirect } from "next/navigation";
import PatientRoom from "./PatientRoom";

export default async function PatientCallPage() {
  const session = await getSession();

  if (!session || session.user.role !== "patient") {
    redirect("/");
  }

  return (
    <div className="h-[calc(100vh-80px)] w-full overflow-hidden flex flex-col px-4 pt-8 pb-4">
      <PatientRoom patientId={session.user.id} />
    </div>
  );
}
