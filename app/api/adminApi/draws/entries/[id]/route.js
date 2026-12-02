import mongoose from "mongoose";
import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";
import { drawModel } from "@/models/drawModel";

const pendingStatuses = ["pending", "waiting_result"];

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
        { success: false, message: "Choose accept or reject for a valid request." },
        { status: 400 },
      );
    }

    await dbConnect();

    if (claimStatus === "rejected") {
      const entry = await drawEntryModel.findOneAndUpdate(
        { _id: id, claimStatus: { $in: pendingStatuses } },
        { claimStatus: "rejected", reviewedAt: new Date() },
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
    }

    const transactionSession = await mongoose.startSession();
    let result;
    try {
      await transactionSession.withTransaction(async () => {
        const entry = await drawEntryModel
          .findOne({ _id: id, claimStatus: { $in: pendingStatuses } })
          .session(transactionSession);
        if (!entry) {
          result = {
            status: 404,
            body: { success: false, message: "Pending request not found." },
          };
          return;
        }

        const draw = await drawModel
          .findById(entry.draw)
          .session(transactionSession);
        if (!draw) {
          result = {
            status: 404,
            body: { success: false, message: "Draw not found." },
          };
          return;
        }
        if (draw.winnerEntry) {
          result = {
            status: 409,
            body: { success: false, message: "This draw already has a winner." },
          };
          return;
        }
        if (!draw.winningCode) {
          result = {
            status: 409,
            body: {
              success: false,
              message: "Set this draw's winning code before accepting a request.",
            },
          };
          return;
        }
        if (entry.code !== draw.winningCode) {
          result = {
            status: 409,
            body: {
              success: false,
              message: "This entry code does not match the draw's winning code.",
            },
          };
          return;
        }
        if (!["review", "closed"].includes(draw.status)) {
          result = {
            status: 409,
            body: {
              success: false,
              message: "Set the winning code from the Draws page before accepting.",
            },
          };
          return;
        }

        const wonDraw = await drawModel.findOneAndUpdate(
          {
            _id: draw._id,
            status: draw.status,
            winningCode: entry.code,
            winnerEntry: null,
          },
          { status: "closed", winnerEntry: entry._id },
          { new: true, session: transactionSession },
        );
        if (!wonDraw) {
          result = {
            status: 409,
            body: { success: false, message: "Another request has already closed this draw." },
          };
          return;
        }

        const approvedEntry = await drawEntryModel.findOneAndUpdate(
          { _id: entry._id, claimStatus: { $in: pendingStatuses } },
          { claimStatus: "approved", reviewedAt: new Date() },
          { new: true, session: transactionSession },
        );
        if (!approvedEntry) {
          throw new Error("The winner request changed during review.");
        }

        await drawEntryModel.updateMany(
          {
            draw: draw._id,
            _id: { $ne: entry._id },
            claimStatus: { $in: pendingStatuses },
          },
          { claimStatus: "rejected", reviewedAt: new Date() },
          { session: transactionSession },
        );

        result = {
          status: 200,
          body: {
            success: true,
            claimStatus: approvedEntry.claimStatus,
            winnerEntryId: approvedEntry._id.toString(),
          },
        };
      });
    } finally {
      await transactionSession.endSession();
    }

    return NextResponse.json(result.body, { status: result.status });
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
