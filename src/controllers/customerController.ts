import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import type { AuthRequest } from "../middleware/auth.js";
import { CartModel } from "../models/Cart.js";
import { OrderModel } from "../models/Order.js";
import { ProductModel } from "../models/Product.js";
import { buildPaginationMeta, getPaginationParams } from "../utils/pagination.js";

export async function listProducts(_req: Request, res: Response): Promise<void> {
  const pagination = getPaginationParams(_req, { defaultLimit: 12, maxLimit: 60 });
  const total = await ProductModel.countDocuments();
  const products = await ProductModel.find()
    .sort({ createdAt: -1 })
    .skip(pagination.skip)
    .limit(pagination.limit)
    .populate("sellerId", "name email");

  res.json({ data: products, pagination: buildPaginationMeta(pagination, total) });
}

export async function productDetails(req: Request, res: Response): Promise<void> {
  const productId = req.params.productId;
  if (!isValidObjectId(productId)) {
    res.status(400).json({ message: "Invalid product id" });
    return;
  }

  const product = await ProductModel.findById(productId).populate("sellerId", "name email role");
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }

  res.json(product);
}

export async function getCart(req: AuthRequest, res: Response): Promise<void> {
  const cart = (await CartModel.findOne({ customerId: req.auth?.userId })) ?? { items: [] };
  res.json(cart);
}

export async function addCartItem(req: AuthRequest, res: Response): Promise<void> {
  const parsed = z.object({ productId: z.string(), quantity: z.number().int().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const product = await ProductModel.findById(parsed.data.productId);
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }
  if (parsed.data.quantity > product.stockQty) {
    res.status(400).json({ message: `Only ${product.stockQty} units available in stock.` });
    return;
  }

  let cart = await CartModel.findOne({ customerId: req.auth?.userId });
  if (!cart) {
    cart = await CartModel.create({ customerId: req.auth?.userId, items: [] });
  }

  const existing = cart.items.find((item) => item.productId.toString() === parsed.data.productId);
  if (existing) {
    existing.quantity = parsed.data.quantity;
    existing.unitPriceSnapshot = product.price;
  } else {
    cart.items.push({
      productId: product._id,
      quantity: parsed.data.quantity,
      unitPriceSnapshot: product.price,
    });
  }

  await cart.save();
  res.json(cart);
}

export async function updateCartItem(req: AuthRequest, res: Response): Promise<void> {
  const parsed = z.object({ quantity: z.number().int().min(0) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.flatten());
    return;
  }

  const cart = await CartModel.findOne({ customerId: req.auth?.userId });
  if (!cart) {
    res.status(404).json({ message: "Cart not found" });
    return;
  }

  const productId = req.params.productId;
  if (parsed.data.quantity === 0) {
    cart.items = cart.items.filter((item) => item.productId.toString() !== productId);
    await cart.save();
    res.json(cart);
    return;
  }

  const product = await ProductModel.findById(productId);
  if (!product) {
    res.status(404).json({ message: "Product not found" });
    return;
  }
  if (parsed.data.quantity > product.stockQty) {
    res.status(400).json({ message: `Only ${product.stockQty} units available in stock.` });
    return;
  }

  const existing = cart.items.find((item) => item.productId.toString() === productId);
  if (existing) {
    existing.quantity = parsed.data.quantity;
    existing.unitPriceSnapshot = product.price;
  } else {
    cart.items.push({
      productId: product._id,
      quantity: parsed.data.quantity,
      unitPriceSnapshot: product.price,
    });
  }

  await cart.save();
  res.json(cart);
}

export async function removeCartItem(req: AuthRequest, res: Response): Promise<void> {
  const cart = await CartModel.findOne({ customerId: req.auth?.userId });
  if (!cart) {
    res.status(404).json({ message: "Cart not found" });
    return;
  }

  cart.items = cart.items.filter((item) => item.productId.toString() !== req.params.productId);
  await cart.save();
  res.json(cart);
}

export async function checkout(req: AuthRequest, res: Response): Promise<void> {
  const cart = await CartModel.findOne({ customerId: req.auth?.userId });
  if (!cart || cart.items.length === 0) {
    res.status(400).json({ message: "Cart is empty" });
    return;
  }

  const orderItems = [];
  let totalAmount = 0;

  for (const item of cart.items) {
    const product = await ProductModel.findById(item.productId);
    if (!product || product.stockQty < item.quantity) {
      res.status(400).json({ message: `Insufficient stock for product ${item.productId.toString()}` });
      return;
    }

    product.stockQty -= item.quantity;
    await product.save();
    totalAmount += item.quantity * product.price;
    orderItems.push({
      productId: product._id,
      sellerId: product.sellerId,
      quantity: item.quantity,
      unitPrice: product.price,
      productName: product.name,
    });
  }

  const order = await OrderModel.create({
    customerId: req.auth?.userId,
    items: orderItems,
    totalAmount,
    status: "completed",
  });

  cart.items = [];
  await cart.save();
  res.status(201).json(order);
}

export async function myOrders(req: AuthRequest, res: Response): Promise<void> {
  const pagination = getPaginationParams(req, { defaultLimit: 10, maxLimit: 50 });
  const query = { customerId: req.auth?.userId };
  const total = await OrderModel.countDocuments(query);
  const orders = await OrderModel.find(query).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit);
  res.json({ data: orders, pagination: buildPaginationMeta(pagination, total) });
}
