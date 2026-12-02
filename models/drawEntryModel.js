import mongoose from "mongoose";

const drawEntrySchema = new mongoose.Schema(
  {
    draw: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Draw",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    code: {
      type: String,
      required: true,
      match: /^\d{4}$/,
    },
    claimStatus: {
      type: String,
      enum: ["not_submitted", "pending", "approved", "rejected", "not_selected"],
      default: "not_submitted",
    },
    claimSubmittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

drawEntrySchema.index({ draw: 1, user: 1 }, { unique: true });
drawEntrySchema.index({ draw: 1, code: 1 }, { unique: true });

export const drawEntryModel =
  mongoose.models.DrawEntry ||
  mongoose.model("DrawEntry", drawEntrySchema);
