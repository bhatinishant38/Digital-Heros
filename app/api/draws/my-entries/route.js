import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";
import { drawModel } from "@/models/drawModel";

export async function GET() {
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
    await dbConnect();
    const entries = await drawEntryModel
      .find({ user: userId })
      .sort({ createdAt: -1 })
      .populate({
        path: "draw",
        model: drawModel,
        select: "month drawDate prizePool status",
      })
      .lean();

    return NextResponse.json({
      success: true,
      entries: entries.map((entry) => ({
        id: entry._id.toString(),
        drawId: entry.draw?._id.toString(),
        code: entry.code,
        claimStatus: entry.claimStatus,
        claimSubmittedAt: entry.claimSubmittedAt,
        draw: entry.draw
          ? {
              month: entry.draw.month,
              drawDate: entry.draw.drawDate,
              prizePool: entry.draw.prizePool,
              status: entry.draw.status,
            }
          : null,
      })),
    });
  } catch (error) {
    console.error("Get draw entries error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch your draw entries." },
      { status: 500 },
    );
  }
}
