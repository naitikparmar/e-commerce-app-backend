import type { Response } from "express";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.js";
import { ProductModel } from "../models/Product.js";
import { buildPaginationMeta, getPaginationParams } from "../utils/pagination.js";

const productSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().nonnegative(),
  stockQty: z.number().int().nonnegative(),
  category: z.string().min(1),
  imageUrl: z.string().url(),
});

export async function listProducts(req: AuthRequest, res: Response): Promise<void> {
  const pagination = getPaginationParams(req, { defaultLimit: 12, maxLimit: 60 });
  const query = { sellerId: req.auth?.userId };
  const total = await ProductModel.countDocuments(query);
  const products = await ProductModel.find(query)
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit);
  res.json({ data: products, pagination: buildPaginationMeta(pagination, total) });
}

export async function createProduct(req: AuthRequest, res: Response): Promise<void> {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const product = await ProductModel.create({ ...parsed.data, sellerId: req.auth?.userId });
  res.status(201).json(product);
}

export async function updateProduct(req: AuthRequest, res: Response): Promise<void> {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const product = await ProductModel.findOneAndUpdate(
    { _id: req.params.id, sellerId: req.auth?.userId },
    parsed.data,
    { new: true }
  );
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }

  res.json(product);
}

export async function deleteProduct(req: AuthRequest, res: Response): Promise<void> {
  const deleted = await ProductModel.findOneAndDelete({ _id: req.params.id, sellerId: req.auth?.userId });
  if (!deleted) {
    res.status(404).json({ message: "Product not found" });
    return;
  }

  res.status(204).send();
}
