import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";
import { drawModel } from "@/models/drawModel";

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
    const [
      totalDraws,
      totalWinners,
      pendingVerifications,
      paidTotal,
      nextDraw,
      winnerRecords,
    ] = await Promise.all([
      drawModel.countDocuments({}),
      drawModel.countDocuments({ winnerEntry: { $ne: null } }),
      drawEntryModel.countDocuments({
        claimStatus: { $in: ["pending", "waiting_result"] },
      }),
      drawEntryModel.aggregate([
        { $match: { payoutStatus: "paid" } },
        { $group: { _id: null, totalAmount: { $sum: "$paidAmount" } } },
      ]),
      drawModel
        .findOne({ status: "open" })
        .sort({ drawDate: 1 })
        .select("drawDate prizePool")
        .lean(),
      drawModel
        .find({ winnerEntry: { $ne: null } })
        .sort({ updatedAt: -1, drawDate: -1 })
        .limit(5)
        .populate({
          path: "winnerEntry",
          select: "user paidAmount payoutStatus",
          populate: { path: "user", select: "username" },
        })
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      totalDraws,
      totalWinners,
      pendingVerifications,
      totalPrizePaid: paidTotal[0]?.totalAmount ?? 0,
      nextDraw: nextDraw
        ? {
            date: nextDraw.drawDate,
            prizePool: nextDraw.prizePool,
          }
        : null,
      recentWinners: winnerRecords.filter((draw) => draw.winnerEntry).map((draw) => ({
        id: draw.winnerEntry?._id.toString(),
        name: draw.winnerEntry?.user?.username || "User",
        month: draw.month,
        prize: draw.winnerEntry?.paidAmount ?? draw.prizePool ?? 0,
        payoutStatus: draw.winnerEntry?.payoutStatus || "unpaid",
      })),
    });
  } catch (error) {
    console.error("Get admin dashboard summary error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch dashboard statistics." },
      { status: 500 },
    );
  }
}
