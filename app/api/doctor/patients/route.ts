import { getSession } from "@/lib/getSession";
import { db } from "@/lib/auth";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

const patientsCollection = db.collection("doctor_patients");

// GET - Fetch all patients for a doctor
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();

    if (!session || session.user.role !== "doctor") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const patients = await patientsCollection
      .find({ doctorId: session.user.id })
      .toArray();

    return NextResponse.json(patients);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch patients" },
      { status: 500 },
    );
  }
}

// POST - Assign a patient to a doctor
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();

    if (!session || session.user.role !== "doctor") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { patientId } = await req.json();

    if (!patientId) {
      return NextResponse.json(
        { error: "Patient ID required" },
        { status: 400 },
      );
    }

    // Check if patient exists
    const usersCollection = db.collection("user");
    const patient = await usersCollection.findOne({
      _id: new ObjectId(patientId),
      role: "patient",
    });

    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    // Check if mapping already exists for THIS PATIENT across ANY doctor
    const existingMapping = await patientsCollection.findOne({
      patientId: patientId,
    });

    if (existingMapping) {
      return NextResponse.json(
        { error: "Patient is already assigned to a doctor" },
        { status: 400 },
      );
    }

    // Create mapping
    const mapping = {
      doctorId: session.user.id,
      patientId: patientId,
      patientName: patient.name,
      patientEmail: patient.email,
      assignedAt: new Date(),
    };

    const result = await patientsCollection.insertOne(mapping);

    return NextResponse.json(
      { message: "Patient assigned", id: result.insertedId },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to assign patient" },
      { status: 500 },
    );
  }
}

// DELETE - Remove patient assignment
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();

    if (!session || session.user.role !== "doctor") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const patientId = searchParams.get("patientId");

    if (!patientId) {
      return NextResponse.json(
        { error: "Patient ID required" },
        { status: 400 },
      );
    }

    const result = await patientsCollection.deleteOne({
      doctorId: session.user.id,
      patientId: patientId,
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "Patient mapping not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ message: "Patient removed" });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to remove patient" },
      { status: 500 },
    );
  }
}
