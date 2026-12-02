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
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid winner request." },
        { status: 400 },
      );
    }

    await dbConnect();
    const entry = await drawEntryModel.findById(id).select("draw claimStatus payoutStatus");
    if (!entry || entry.claimStatus !== "approved") {
      return NextResponse.json(
        { success: false, message: "Approved winner not found." },
        { status: 404 },
      );
    }

    const draw = await drawModel
      .findOne({ _id: entry.draw, winnerEntry: entry._id })
      .select("prizePool");
    if (!draw) {
      return NextResponse.json(
        { success: false, message: "This entry is not the selected winner." },
        { status: 409 },
      );
    }
    if (entry.payoutStatus === "paid") {
      return NextResponse.json(
        { success: false, message: "This prize has already been marked as paid." },
        { status: 409 },
      );
    }

    const paidAt = new Date();
    const updatedEntry = await drawEntryModel.findOneAndUpdate(
      { _id: entry._id, claimStatus: "approved", payoutStatus: { $ne: "paid" } },
      {
        payoutStatus: "paid",
        paidAmount: draw.prizePool,
        paidAt,
      },
      { new: true },
    );
    if (!updatedEntry) {
      return NextResponse.json(
        { success: false, message: "This prize has already been marked as paid." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      paidAmount: updatedEntry.paidAmount,
      paidAt: updatedEntry.paidAt,
    });
  } catch (error) {
    console.error("Mark draw prize paid error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to record the prize payout." },
      { status: 500 },
    );
  }
}
