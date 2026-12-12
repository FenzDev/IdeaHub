import { Schema, model, type Document, type Types } from "mongoose";

export interface IComment extends Document {
  userId: Types.ObjectId;
  ideaId: Types.ObjectId;
  content: string;
}

const commentSchema = new Schema<IComment>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ideaId: { type: Schema.Types.ObjectId, ref: "Idea", required: true, index: true },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  },
  { timestamps: true },
);

export const Comment = model<IComment>("Comment", commentSchema);
