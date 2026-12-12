import { Schema, model, type Document, type Types } from "mongoose";

export interface IAiUsage extends Document {
  userId: Types.ObjectId;
  day: string;
  used: number;
  expiresAt: Date;
}

const aiUsageSchema = new Schema<IAiUsage>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true },
  used: { type: Number, required: true, min: 0 },
  expiresAt: { type: Date, required: true },
});

aiUsageSchema.index({ userId: 1, day: 1 }, { unique: true });
aiUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AiUsage = model<IAiUsage>("AiUsage", aiUsageSchema);
