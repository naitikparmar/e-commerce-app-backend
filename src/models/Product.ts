import { Schema, Types, model } from "mongoose";

export interface ProductDocument {
  sellerId: Types.ObjectId;
  name: string;
  description: string;
  price: number;
  stockQty: number;
  category: string;
  imageUrl: string;
}

const productSchema = new Schema<ProductDocument>(
  {
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    stockQty: { type: Number, required: true, min: 0 },
    category: { type: String, required: true },
    imageUrl: { type: String, required: true },
  },
  { timestamps: true }
);

export const ProductModel = model<ProductDocument>("Product", productSchema);
