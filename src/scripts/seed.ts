import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { config } from "../config.js";
import { ProductModel } from "../models/Product.js";
import { UserModel } from "../models/User.js";

async function seed(): Promise<void> {
  await mongoose.connect(config.mongoUri);
  await Promise.all([UserModel.deleteMany({}), ProductModel.deleteMany({})]);
  const passwordHash = await bcrypt.hash("Password123!", 10);
  const admin = await UserModel.create({
    name: "Admin User",
    email: "admin@example.com",
    role: "admin",
    passwordHash,
    emailVerified: true,
    verificationToken: null,
    verificationTokenExpiry: null,
  });
  const seller = await UserModel.create({
    name: "Seller User",
    email: "seller@example.com",
    role: "seller",
    passwordHash,
    emailVerified: true,
    verificationToken: null,
    verificationTokenExpiry: null,
  });
  const customer = await UserModel.create({
    name: "Customer User",
    email: "customer@example.com",
    role: "customer",
    passwordHash,
    emailVerified: true,
    verificationToken: null,
    verificationTokenExpiry: null,
  });
  await ProductModel.create([
    {
      sellerId: seller._id,
      name: "Wireless Headphones",
      description: "Noise-cancelling over-ear headphones",
      price: 120,
      stockQty: 25,
      category: "Electronics",
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
    },
    {
      sellerId: seller._id,
      name: "Running Shoes",
      description: "Breathable running shoes for daily training",
      price: 80,
      stockQty: 40,
      category: "Sports",
      imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
    },
  ]);
  console.log("Seed complete:");
  console.log({ admin: admin.email, seller: seller.email, customer: customer.email, password: "Password123``!" });
  await mongoose.disconnect();
}

seed().catch((error: unknown) => {
  console.error("Seed failed", error);
  process.exit(1);
});
