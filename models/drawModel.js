import mongoose from "mongoose";

const drawSchema = new mongoose.Schema(
  {
    month: {
      type: String,
      required: true,
      match: /^\d{4}-(0[1-9]|1[0-2])$/,
    },
    drawDate: { type: Date, required: true },
    prizePool: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
    },
    winningCode: {
      type: String,
      default: null,
      match: /^\d{4}$/,
    },
  },
  { timestamps: true },
);

drawSchema.index({ month: 1 }, { unique: true });

export const drawModel =
  mongoose.models.Draw || mongoose.model("Draw", drawSchema);
