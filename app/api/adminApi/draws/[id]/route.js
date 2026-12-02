import mongoose from "mongoose";
import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";
import { drawModel } from "@/models/drawModel";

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
    const winningCode = body?.winningCode;

    if (!mongoose.isValidObjectId(id) || !/^\d{4}$/.test(winningCode || "")) {
      return NextResponse.json(
        { success: false, message: "Enter a valid 4-digit winning code." },
        { status: 400 },
      );
    }

    await dbConnect();
    const draw = await drawModel.findById(id);
    if (!draw) {
      return NextResponse.json(
        { success: false, message: "Draw not found." },
        { status: 404 },
      );
    }
    if (draw.status !== "open") {
      return NextResponse.json(
        { success: false, message: "The winning code for this draw is already set." },
        { status: 409 },
      );
    }

    draw.winningCode = winningCode;
    draw.status = "review";
    await draw.save();

    const entries = await drawEntryModel.countDocuments({ draw: draw._id });
    return NextResponse.json({
      success: true,
      draw: {
        id: draw._id.toString(),
        month: draw.month,
        drawDate: draw.drawDate,
        prizePool: draw.prizePool,
        status: draw.status,
        winningCode: draw.winningCode,
        entries,
      },
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }

    console.error("Set draw winning code error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to set the winning code." },
      { status: 500 },
    );
  }
}
