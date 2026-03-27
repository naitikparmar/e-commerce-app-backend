import { Schema, Types, model } from "mongoose";

interface CartItem {
  productId: Types.ObjectId;
  quantity: number;
  unitPriceSnapshot: number;
}

export interface CartDocument {
  customerId: Types.ObjectId;
  items: CartItem[];
}

const cartSchema = new Schema<CartDocument>(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: [
      {
        productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        quantity: { type: Number, required: true, min: 1 },
        unitPriceSnapshot: { type: Number, required: true, min: 0 },
      },
    ],
  },
  { timestamps: true }
);

export const CartModel = model<CartDocument>("Cart", cartSchema);
