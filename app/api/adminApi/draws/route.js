import mongoose from "mongoose";
import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { drawEntryModel } from "@/models/drawEntryModel";
import { drawModel } from "@/models/drawModel";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    return {
      error: NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 },
      ),
    };
  }
  if (session.user.role !== "admin") {
    return {
      error: NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 },
      ),
    };
  }
  return {};
}

export async function GET() {
  await connection();
  const authorization = await requireAdmin();
  if (authorization.error) return authorization.error;

  try {
    await dbConnect();
    const [draws, entryCounts] = await Promise.all([
      drawModel.find({}).sort({ month: -1 }).lean(),
      drawEntryModel.aggregate([
        { $group: { _id: "$draw", entries: { $sum: 1 } } },
      ]),
    ]);
    const countsByDraw = new Map(
      entryCounts.map((record) => [record._id.toString(), record.entries]),
    );

    return NextResponse.json({
      success: true,
      draws: draws.map((draw) => ({
        id: draw._id.toString(),
        month: draw.month,
        drawDate: draw.drawDate,
        prizePool: draw.prizePool,
        status: draw.status,
        winningCode: draw.winningCode,
        entries: countsByDraw.get(draw._id.toString()) || 0,
      })),
    });
  } catch (error) {
    console.error("Get admin draws error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch draws." },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  await connection();
  const authorization = await requireAdmin();
  if (authorization.error) return authorization.error;

  try {
    const body = await request.json();
    const month = body?.month;
    const drawDate = new Date(body?.drawDate);
    const prizePool = Number(body?.prizePool);

    if (
      typeof month !== "string" ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
      Number.isNaN(drawDate.getTime()) ||
      drawDate.toISOString().slice(0, 7) !== month ||
      !Number.isFinite(prizePool) ||
      prizePool < 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid month, draw date, and non-negative prize pool.",
        },
        { status: 400 },
      );
    }

    await dbConnect();
    const draw = await drawModel.create({
      month,
      drawDate,
      prizePool,
    });

    return NextResponse.json(
      {
        success: true,
        draw: {
          id: draw._id.toString(),
          month: draw.month,
          drawDate: draw.drawDate,
          prizePool: draw.prizePool,
          status: draw.status,
          winningCode: draw.winningCode,
          entries: 0,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }
    if (error?.code === 11000) {
      return NextResponse.json(
        { success: false, message: "A draw already exists for that month." },
        { status: 409 },
      );
    }

    console.error("Create draw error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to create draw." },
      { status: 500 },
    );
  }
}
