import mongoose from "mongoose";
import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";
import { drawModel } from "@/models/drawModel";

export async function POST(request) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return NextResponse.json(
      { success: false, message: "Authentication required." },
      { status: 401 },
    );
  }

  try {
    const body = await request.json();
    const { drawId, code } = body || {};

    if (!mongoose.isValidObjectId(drawId) || !/^\d{4}$/.test(code || "")) {
      return NextResponse.json(
        { success: false, message: "Enter your 4-digit entry code." },
        { status: 400 },
      );
    }

    await dbConnect();
    const draw = await drawModel
      .findById(drawId)
      .select("status winningCode winnerEntry");
    if (!draw) {
      return NextResponse.json(
        { success: false, message: "Draw not found." },
        { status: 404 },
      );
    }
    if (draw.status === "closed" && draw.winnerEntry) {
      return NextResponse.json(
        { success: false, message: "This draw already has a winner." },
        { status: 409 },
      );
    }

    const entry = await drawEntryModel.findOne({ draw: drawId, user: userId });
    if (!entry) {
      return NextResponse.json(
        { success: false, message: "You do not have an entry for this draw." },
        { status: 404 },
      );
    }

    if (entry.claimStatus !== "not_submitted") {
      return NextResponse.json(
        { success: false, message: "You have already submitted this entry." },
        { status: 409 },
      );
    }

    if (entry.code !== code) {
      return NextResponse.json(
        { success: false, message: "That code does not match your entry." },
        { status: 400 },
      );
    }

    entry.claimSubmittedAt = new Date();
    entry.claimStatus = "pending";
    await entry.save();

    return NextResponse.json({
      success: true,
      claimStatus: entry.claimStatus,
      message: "Your request was sent to the admin for review.",
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }
    if (error?.name === "ValidationError") {
      console.error("Draw claim validation error:", error);
      return NextResponse.json(
        { success: false, message: `Unable to save request: ${error.message}` },
        { status: 400 },
      );
    }

    console.error("Submit draw claim error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to submit your code." },
      { status: 500 },
    );
  }
}
