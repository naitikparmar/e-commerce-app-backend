import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { config } from "../config.js";
import type { AuthRequest } from "../middleware/auth.js";
import { UserModel } from "../models/User.js";

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.email(),
  password: z.string().min(6),
  role: z.literal("customer"),
});

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const exists = await UserModel.findOne({ email: parsed.data.email });
  if (exists) {
    res.status(409).json({ message: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const verificationToken = crypto.randomBytes(24).toString("hex");
  const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await UserModel.create({
    ...parsed.data,
    passwordHash,
    emailVerified: false,
    verificationToken,
    verificationTokenExpiry,
  });

  console.log(
    `Verify email for ${user.email}: http://localhost:${config.port}/api/auth/verify-email?token=${verificationToken}`
  );
  res.status(201).json({ message: "Registration successful. Please verify your email before login." });
}

export async function login(req: Request, res: Response): Promise<void> {
  const schema = z.object({ email: z.email(), password: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const user = await UserModel.findOne({ email: parsed.data.email });
  if (!user) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }

  const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!isValid) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }

  if (!user.emailVerified) {
    res.status(403).json({ message: "Please verify your email first." });
    return;
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, config.jwtSecret, { expiresIn: "1d" });
  res.json({
    token,
    user: { id: user.id, role: user.role, email: user.email, name: user.name, imageUrl: user.imageUrl ?? null },
  });
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  const user = await UserModel.findById(req.auth?.userId).select("-passwordHash");
  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  res.json(user);
}

export async function updateMe(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    name: z.string().min(1).optional(),
    imageUrl: z.string().url().nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const updated = await UserModel.findByIdAndUpdate(
    req.auth?.userId,
    { $set: parsed.data },
    { new: true, runValidators: true, select: "-passwordHash" }
  );
  if (!updated) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  res.json(updated);
}

export async function verifyEmail(req: Request, res: Response): Promise<void> {
  const token = String(req.query.token ?? "");
  if (!token) {
    res.status(400).json({ message: "Verification token is required." });
    return;
  }

  const user = await UserModel.findOne({ verificationToken: token });
  if (!user || !user.verificationTokenExpiry || user.verificationTokenExpiry.getTime() < Date.now()) {
    res.status(400).json({ message: "Invalid or expired verification token." });
    return;
  }

  user.emailVerified = true;
  user.verificationToken = null;
  user.verificationTokenExpiry = null;
  await user.save();

  res.json({ message: "Email verification completed. You can now login." });
}

export async function resendVerification(req: Request, res: Response): Promise<void> {
  const schema = z.object({ email: z.email() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const user = await UserModel.findOne({ email: parsed.data.email });
  if (!user) {
    res.status(404).json({ message: "User not found." });
    return;
  }
  if (user.emailVerified) {
    res.status(400).json({ message: "Email is already verified." });
    return;
  }

  const token = crypto.randomBytes(24).toString("hex");
  user.verificationToken = token;
  user.verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  console.log(`Resend verification for ${user.email}: http://localhost:${config.port}/api/auth/verify-email?token=${token}`);
  res.json({ message: "Verification link re-sent (console log)." });
}
