import { auth } from "@/app/api/auth/[...nextauth]/auth";
import dbConnect from "@/lib/dbConnect";
import { DonationModel } from "@/models/donationModel";
import { connection, NextResponse } from "next/server";

const serializeReference = (reference) => {
  if (!reference) return null;
  if (typeof reference === "string") return reference;
  if (typeof reference === "object" && reference._id) {
    return {
      ...reference,
      _id: reference._id.toString(),
    };
  }
  if (reference.toString && typeof reference.toObject !== "function") {
    return reference.toString();
  }
  if (typeof reference.toObject === "function") {
    const value = reference.toObject();
    return {
      ...value,
      _id: value._id?.toString(),
    };
  }
  return reference;
};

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
    const records = await DonationModel.find({})
      .populate("user", "username email phone image")
      .populate("charity", "name category image")
      .sort({ createdAt: -1 })
      .lean();

    const allDonations = records.map((donation) => ({
      ...donation,
      _id: donation._id.toString(),
      user: serializeReference(donation.user),
      charity: serializeReference(donation.charity),
    }));

    return NextResponse.json({ success: true, allDonations });
  } catch (error) {
    console.error("Get donations error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch donations." },
      { status: 500 },
    );
  }
}