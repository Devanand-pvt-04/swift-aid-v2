import Navbar from "@/components/NavBar";

export default async function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar role="doctor" />
      <div className="p-6">{children}</div>
    </>
  );
}
