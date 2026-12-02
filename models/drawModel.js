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
      enum: ["open", "review", "closed"],
      default: "open",
    },
    winningCode: {
      type: String,
      default: null,
      match: /^\d{4}$/,
    },
    winnerEntry: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DrawEntry",
      default: null,
    },
  },
  { timestamps: true },
);

drawSchema.index({ month: 1 }, { unique: true });

const cachedDrawModel = mongoose.models.Draw;
if (
  cachedDrawModel &&
  (!cachedDrawModel.schema.path("status").enumValues.includes("review") ||
    !cachedDrawModel.schema.path("winnerEntry"))
) {
  mongoose.deleteModel("Draw");
}

export const drawModel =
  mongoose.models.Draw || mongoose.model("Draw", drawSchema);
