import { Schema, model, type Document, type Types } from "mongoose";

export interface IVote extends Document {
  userId: Types.ObjectId;
  ideaId: Types.ObjectId;
}

const voteSchema = new Schema<IVote>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    ideaId: { type: Schema.Types.ObjectId, ref: "Idea", required: true },
  },
  { timestamps: true },
);

voteSchema.index({ userId: 1, ideaId: 1 }, { unique: true });

export const Vote = model<IVote>("Vote", voteSchema);
