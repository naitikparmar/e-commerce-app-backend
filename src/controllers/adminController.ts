import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { OrderModel } from "../models/Order.js";
import { ProductModel } from "../models/Product.js";
import { UserModel } from "../models/User.js";
import type { UserRole } from "../types/index.js";
import { buildPaginationMeta, getPaginationParams } from "../utils/pagination.js";

function getDateFilterBounds(filter: string): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  switch (filter) {
    case "today":
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    case "thisMonth":
      return {
        start: new Date(now.getFullYear(), now.getMonth(), 1),
        end: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
      };
    case "lastMonth":
      return {
        start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        end: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
      };
    case "thisYear":
      return {
        start: new Date(now.getFullYear(), 0, 1),
        end: new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999),
      };
    default:
      return {
        start: new Date(now.getFullYear(), 0, 1),
        end: new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999),
      };
  }
}

export async function dashboard(req: Request, res: Response): Promise<void> {
  const filter = String(req.query.filter ?? "thisMonth");
  const { start, end } = getDateFilterBounds(filter);
  const dateRangeQuery = { createdAt: { $gte: start, $lte: end } };

  const orders = await OrderModel.find(dateRangeQuery);
  const totalSales = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const totalCustomers = await UserModel.countDocuments({ role: "customer" });
  const totalProducts = await ProductModel.countDocuments();

  const topSalesProducts = await OrderModel.aggregate([
    { $match: dateRangeQuery },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.productId",
        productName: { $first: "$items.productName" },
        unitPrice: { $first: "$items.unitPrice" },
        soldQuantity: { $sum: "$items.quantity" },
      },
    },
    { $sort: { soldQuantity: -1 } },
    { $limit: 5 },
  ]);

  const salesGraph = await OrderModel.aggregate([
    { $match: dateRangeQuery },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        revenue: { $sum: "$totalAmount" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    filter,
    stats: { totalSales, totalCustomers, totalProducts },
    topSalesProducts,
    salesGraph,
  });
}

export async function users(_req: Request, res: Response): Promise<void> {
  const pagination = getPaginationParams(_req, { defaultLimit: 10, maxLimit: 100 });
  const roleParam = String(_req.query.role ?? "").trim();
  const role = (roleParam ? roleParam : null) as UserRole | null;
  const query = role ? { role } : {};

  const total = await UserModel.countDocuments(query);
  const users = await UserModel.find(query)
    .select("-passwordHash")
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit);

  res.json({ data: users, pagination: buildPaginationMeta(pagination, total) });
}

export async function products(_req: Request, res: Response): Promise<void> {
  const pagination = getPaginationParams(_req, { defaultLimit: 12, maxLimit: 100 });
  const total = await ProductModel.countDocuments();
  const products = await ProductModel.find().sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit);
  res.json({ data: products, pagination: buildPaginationMeta(pagination, total) });
}

export async function transactions(_req: Request, res: Response): Promise<void> {
  const pagination = getPaginationParams(_req, { defaultLimit: 12, maxLimit: 100 });
  const total = await OrderModel.countDocuments();
  const transactions = await OrderModel.find().sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit);
  res.json({ data: transactions, pagination: buildPaginationMeta(pagination, total) });
}

export async function createSeller(req: Request, res: Response): Promise<void> {
  const schema = z.object({
    name: z.string().min(1),
    email: z.email(),
    password: z.string().min(6),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const existing = await UserModel.findOne({ email: parsed.data.email });
  if (existing) {
    res.status(409).json({ message: "Email already exists." });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const seller = await UserModel.create({
    name: parsed.data.name,
    email: parsed.data.email,
    role: "seller",
    passwordHash,
    emailVerified: true,
    verificationToken: null,
    verificationTokenExpiry: null,
  });

  res.status(201).json({ id: seller.id, name: seller.name, email: seller.email, role: seller.role });
}
