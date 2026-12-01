import { auth } from "@/app/api/auth/[...nextauth]/auth";
import dbConnect from "@/lib/dbConnect";
import { DonationModel } from "@/models/donationModel";
import { connection, NextResponse } from "next/server";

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
    const [result] = await DonationModel.aggregate([
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$amount" },
        },
      },
    ]);

    return NextResponse.json({
      success: true,
      totalAmount: result?.totalAmount ?? 0,
    });
  } catch (error) {
    console.error("Get donation total error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch donation total." },
      { status: 500 },
    );
  }
}
