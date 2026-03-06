"use client";

import { useState, useEffect } from "react";

interface Patient {
  _id: string;
  doctorId: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  assignedAt: string;
}

interface AllPatient {
  _id: string;
  name: string;
  email: string;
  role: string;
}

export default function DoctorPatients() {
  const [assignedPatients, setAssignedPatients] = useState<Patient[]>([]);
  const [allPatients, setAllPatients] = useState<AllPatient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchAssignedPatients();
    fetchAllPatients();
  }, []);

  const fetchAssignedPatients = async () => {
    try {
      const res = await fetch("/api/doctor/patients");
      if (res.ok) {
        const data = await res.json();
        setAssignedPatients(data);
      }
    } catch (error) {
      console.error("Failed to fetch patients");
    }
  };

  const fetchAllPatients = async () => {
    try {
      const res = await fetch("/api/patients");
      if (res.ok) {
        const data = await res.json();
        setAllPatients(data);
      }
    } catch (error) {
      console.error("Failed to fetch all patients");
    }
  };

  const assignPatient = async () => {
    if (!selectedPatientId) {
      setMessage("Please select a patient");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/doctor/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: selectedPatientId }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage("Patient assigned successfully!");
        setSelectedPatientId("");
        fetchAssignedPatients();
      } else {
        setMessage(data.error || "Failed to assign patient");
      }
    } catch (error) {
      setMessage("Error assigning patient");
    } finally {
      setLoading(false);
    }
  };

  const removePatient = async (patientId: string) => {
    if (!window.confirm("Are you sure you want to remove this patient?")) {
      return;
    }

    try {
      const res = await fetch(`/api/doctor/patients?patientId=${patientId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setMessage("Patient removed successfully!");
        fetchAssignedPatients();
      } else {
        setMessage("Failed to remove patient");
      }
    } catch (error) {
      setMessage("Error removing patient");
    }
  };

  const availablePatients = allPatients.filter(
    (patient) =>
      patient.role === "patient" &&
      !assignedPatients.some((ap) => ap.patientId === patient._id),
  );

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Manage Patients</h1>

      {message && (
        <div className="p-4 bg-blue-100 text-blue-800 rounded-lg">
          {message}
        </div>
      )}

      <div className="border p-6 rounded-lg bg-white shadow">
        <h2 className="text-xl font-semibold mb-4">Assign New Patient</h2>
        <div className="flex gap-4">
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="flex-1 border rounded-lg px-4 py-2"
          >
            <option value="">Select a patient...</option>
            {availablePatients.map((patient) => (
              <option key={patient._id} value={patient._id}>
                {patient.name} ({patient.email})
              </option>
            ))}
          </select>
          <button
            onClick={assignPatient}
            disabled={loading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
          >
            {loading ? "Assigning..." : "Assign"}
          </button>
        </div>
      </div>

      <div className="border p-6 rounded-lg bg-white shadow">
        <h2 className="text-xl font-semibold mb-4">
          Manage Assigned Patients ({assignedPatients.length})
        </h2>
        {assignedPatients.length === 0 ? (
          <p className="text-gray-500">No patients assigned yet</p>
        ) : (
          <div className="space-y-3">
            {assignedPatients.map((patient) => (
              <div
                key={patient.patientId}
                className="flex justify-between items-center border p-4 rounded-lg bg-gray-50"
              >
                <div>
                  <p className="font-semibold">{patient.patientName}</p>
                  <p className="text-gray-600 text-sm">
                    {patient.patientEmail}
                  </p>
                  <p className="text-gray-500 text-xs">
                    Assigned:{" "}
                    {new Date(patient.assignedAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => removePatient(patient.patientId)}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
