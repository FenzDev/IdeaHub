import { Schema, model, type Document } from "mongoose";

export type UserRole = "member" | "admin";

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  fullName: string;
  bio: string;
  avatarUrl: string;
  role: UserRole;
}

const userSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false },
    fullName: { type: String, required: true, trim: true },
    bio: { type: String, default: "", maxlength: 500 },
    avatarUrl: { type: String, default: "" },
    role: { type: String, enum: ["member", "admin"], default: "member" },
  },
  { timestamps: true },
);

export const User = model<IUser>("User", userSchema);
