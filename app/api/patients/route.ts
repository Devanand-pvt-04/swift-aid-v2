import { getSession } from "@/lib/getSession";
import { db } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

// GET - Fetch all patients
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const usersCollection = db.collection("user");
    const patients = await usersCollection
      .find({ role: "patient" })
      .project({ name: 1, email: 1, role: 1 })
      .toArray();

    return NextResponse.json(patients);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch patients" },
      { status: 500 },
    );
  }
}
