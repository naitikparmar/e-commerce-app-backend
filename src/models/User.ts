import { Schema, model } from "mongoose";
import type { UserRole } from "../types/index.js";

export interface UserDocument {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  imageUrl: string | null;
  emailVerified: boolean;
  verificationToken: string | null;
  verificationTokenExpiry: Date | null;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "seller", "customer"],
      required: true,
    },
    imageUrl: { type: String, default: null },
    emailVerified: { type: Boolean, default: false },
    verificationToken: { type: String, default: null },
    verificationTokenExpiry: { type: Date, default: null },
  },
  { timestamps: true }
);

export const UserModel = model<UserDocument>("User", userSchema);
