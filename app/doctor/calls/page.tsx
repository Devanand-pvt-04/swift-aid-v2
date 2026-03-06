"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Patient {
  _id: string;
  doctorId: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  assignedAt: string;
}

export default function DoctorCallsPage() {
  const router = useRouter();
  const [assignedPatients, setAssignedPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssignedPatients = async () => {
      try {
        const res = await fetch("/api/doctor/patients");
        if (res.ok) {
          const data = await res.json();
          setAssignedPatients(data);
        }
      } catch (error) {
        console.error("Failed to fetch patients");
      } finally {
        setLoading(false);
      }
    };

    fetchAssignedPatients();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Video Consultations</h1>

      <div className="border p-6 rounded-lg bg-white shadow">
        <h2 className="text-xl font-semibold mb-4">
          Available Patient Rooms ({assignedPatients.length})
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading patients...</p>
        ) : assignedPatients.length === 0 ? (
          <p className="text-gray-500">
            No patients available for calls. Assign patients in the Manage
            Patients tab first.
          </p>
        ) : (
          <div className="space-y-3">
            {assignedPatients.map((patient) => (
              <div
                key={`call-${patient.patientId}`}
                className="flex justify-between items-center border p-4 rounded-lg bg-gray-50"
              >
                <div>
                  <p className="font-semibold">{patient.patientName}</p>
                  <p className="text-gray-600 text-sm">
                    Room ID: {patient.patientId}
                  </p>
                </div>
                <button
                  onClick={() =>
                    router.push(`/doctor/call/${patient.patientId}`)
                  }
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                >
                  Join Call
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
