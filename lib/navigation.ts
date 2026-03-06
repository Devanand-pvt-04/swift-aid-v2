export const roleNavigation = {
  patient: [
    { name: "Dashboard", href: "/patient" },
    { name: "Video Call", href: "/patient/call" },
    { name: "Vitals", href: "/patient/vitals" },
    { name: "Appointments", href: "/patient/appointments" },
    { name: "Records", href: "/patient/records" },
  ],
  doctor: [
    { name: "Dashboard", href: "/doctor" },
    { name: "Video Calls", href: "/doctor/calls" },
    { name: "Patients", href: "/doctor/patients" },
    { name: "Schedule", href: "/doctor/schedule" },
  ],
  admin: [
    { name: "Dashboard", href: "/admin" },
    { name: "Users", href: "/admin/users" },
    { name: "Settings", href: "/admin/settings" },
  ],
};
