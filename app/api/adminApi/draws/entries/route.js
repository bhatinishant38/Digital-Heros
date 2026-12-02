import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";
import { drawModel } from "@/models/drawModel";
import UserModel from "@/models/userModel";

export async function GET() {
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
    await dbConnect();
    const entries = await drawEntryModel
      .find({
        claimStatus: {
          $in: ["pending", "waiting_result", "approved", "rejected"],
        },
      })
      .sort({ claimSubmittedAt: -1 })
      .populate({
        path: "user",
        model: UserModel,
        select: "username email",
      })
      .populate({
        path: "draw",
        model: drawModel,
        select: "month drawDate prizePool status winningCode winnerEntry",
      })
      .lean();

    return NextResponse.json({
      success: true,
      entries: entries.map((entry) => ({
        id: entry._id.toString(),
        code: entry.code,
        claimStatus: entry.claimStatus,
        claimSubmittedAt: entry.claimSubmittedAt,
        payoutStatus: entry.payoutStatus || "unpaid",
        paidAmount: entry.paidAmount,
        paidAt: entry.paidAt,
        user: entry.user
          ? {
              name: entry.user.username,
              email: entry.user.email,
            }
          : null,
        draw: entry.draw
          ? {
              month: entry.draw.month,
              drawDate: entry.draw.drawDate,
              prizePool: entry.draw.prizePool,
              status: entry.draw.status,
              winningCode: entry.draw.winningCode,
              winnerEntry: entry.draw.winnerEntry?.toString() || null,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error("Get draw claims error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch draw requests." },
      { status: 500 },
    );
  }
}
