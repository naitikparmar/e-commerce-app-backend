import { Schema, Types, model } from "mongoose";

interface OrderItem {
  productId: Types.ObjectId;
  sellerId: Types.ObjectId;
  quantity: number;
  unitPrice: number;
  productName: string;
}

export interface OrderDocument {
  customerId: Types.ObjectId;
  items: OrderItem[];
  totalAmount: number;
  status: "completed";
}

const orderSchema = new Schema<OrderDocument>(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
        productName: { type: String, required: true },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["completed"], default: "completed" },
  },
  { timestamps: true }
);

export const OrderModel = model<OrderDocument>("Order", orderSchema);
