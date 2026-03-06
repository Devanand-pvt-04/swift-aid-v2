import Navbar from "@/components/NavBar";

export default async function PatientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar role="patient" />
      <div>{children}</div>
    </>
  );
}
