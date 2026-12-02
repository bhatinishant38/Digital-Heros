import mongoose from "mongoose";
import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";

export async function PATCH(request, { params }) {
  await connection();
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Authentication required." },
      { status: 401 },
    );
  }
  if (session.user.role !== "admin") {
    return NextResponse.json(
      { success: false, message: "Admin access required." },
      { status: 403 },
    );
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const claimStatus = body?.claimStatus;

    if (
      !mongoose.isValidObjectId(id) ||
      !["approved", "rejected"].includes(claimStatus)
    ) {
      return NextResponse.json(
        { success: false, message: "Choose approve or reject for a valid request." },
        { status: 400 },
      );
    }

    await dbConnect();
    const entry = await drawEntryModel.findOneAndUpdate(
      { _id: id, claimStatus: "pending" },
      { claimStatus, reviewedAt: new Date() },
      { new: true },
    );
    if (!entry) {
      return NextResponse.json(
        { success: false, message: "Pending request not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      claimStatus: entry.claimStatus,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }

    console.error("Review draw claim error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update draw request." },
      { status: 500 },
    );
  }
}
