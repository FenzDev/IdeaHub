import { Schema, model, type Document, type Types } from "mongoose";

export const IDEA_CATEGORIES = [
  "Events",
  "Workshops",
  "Technology",
  "Community",
  "Other",
] as const;
export const IDEA_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "archived",
] as const;

export type IdeaCategory = (typeof IDEA_CATEGORIES)[number];
export type IdeaStatus = (typeof IDEA_STATUSES)[number];

export interface IIdea extends Document {
  userId: Types.ObjectId;
  title: string;
  description: string;
  category: IdeaCategory;
  status: IdeaStatus;
  isFeatured: boolean;
  rejectionReason: string;
  publishedAt?: Date;
}

const ideaSchema = new Schema<IIdea>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 5000 },
    category: { type: String, enum: IDEA_CATEGORIES, required: true },
    status: { type: String, enum: IDEA_STATUSES, default: "pending", index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    rejectionReason: { type: String, default: "", maxlength: 1000 },
    publishedAt: { type: Date },
  },
  { timestamps: true },
);

ideaSchema.index({ status: 1, isFeatured: -1, publishedAt: -1 });

export const Idea = model<IIdea>("Idea", ideaSchema);
