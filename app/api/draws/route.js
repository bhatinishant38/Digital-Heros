import { randomInt } from "node:crypto";
import mongoose from "mongoose";
import { auth } from "@/app/api/auth/[...nextauth]/auth";
import { connection, NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { hasActiveSubscription } from "@/lib/hasActiveSubscription";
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
    const draws = await drawModel.find({ status: "open" }).sort({ month: -1 }).lean();
    const canParticipate =
      session.user.role === "user" && (await hasActiveSubscription(userId));
    const entries = await drawEntryModel
      .find({ user: userId, draw: { $in: draws.map((draw) => draw._id) } })
      .select("draw code")
      .lean();
    const entriesByDraw = new Map(
      entries.map((entry) => [entry.draw.toString(), entry.code]),
    );

    return NextResponse.json({
      success: true,
      canParticipate,
      draws: draws.map((draw) => ({
        id: draw._id.toString(),
        month: draw.month,
        drawDate: draw.drawDate,
        prizePool: draw.prizePool,
        entryCode: entriesByDraw.get(draw._id.toString()) || null,
      })),
    });
  } catch (error) {
    console.error("Get draws error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch draws." },
      { status: 500 },
    );
  }
}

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

  if (session.user.role !== "user") {
    return NextResponse.json(
      { success: false, message: "Only user accounts can join draws." },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    const drawId = body?.drawId;

    if (!mongoose.isValidObjectId(drawId)) {
      return NextResponse.json(
        { success: false, message: "Choose a valid draw." },
        { status: 400 },
      );
    }

    await dbConnect();
    if (!(await hasActiveSubscription(userId))) {
      return NextResponse.json(
        {
          success: false,
          message: "An active subscription is required to participate.",
        },
        { status: 403 },
      );
    }

    const draw = await drawModel.findById(drawId).select("status");
    if (!draw || draw.status !== "open") {
      return NextResponse.json(
        { success: false, message: "This draw is no longer open." },
        { status: 409 },
      );
    }

    const existingEntry = await drawEntryModel.findOne({
      draw: drawId,
      user: userId,
    });
    if (existingEntry) {
      return NextResponse.json({
        success: true,
        entryCode: existingEntry.code,
        alreadyJoined: true,
      });
    }

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const code = randomInt(0, 10000).toString().padStart(4, "0");

      try {
        const entry = await drawEntryModel.create({
          draw: drawId,
          user: userId,
          code,
        });

        return NextResponse.json(
          { success: true, entryCode: entry.code, alreadyJoined: false },
          { status: 201 },
        );
      } catch (error) {
        if (error?.code !== 11000) {
          throw error;
        }

        const duplicateEntry = await drawEntryModel.findOne({
          draw: drawId,
          user: userId,
        });
        if (duplicateEntry) {
          return NextResponse.json({
            success: true,
            entryCode: duplicateEntry.code,
            alreadyJoined: true,
          });
        }
      }
    }

    return NextResponse.json(
      { success: false, message: "Unable to assign a code. Please try again." },
      { status: 409 },
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 },
      );
    }

    console.error("Join draw error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to join this draw." },
      { status: 500 },
    );
  }
}
