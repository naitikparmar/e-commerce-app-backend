import type { JwtPayload } from "jsonwebtoken";

export type UserRole = "admin" | "seller" | "customer";

export interface AuthJwtPayload extends JwtPayload {
  userId: string;
  role: UserRole;
}
