import type { Request } from "express";

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function getPaginationParams(req: Request, options?: { defaultLimit?: number; maxLimit?: number }): PaginationParams {
  const defaultLimit = options?.defaultLimit ?? 12;
  const maxLimit = options?.maxLimit ?? 100;

  const rawPage = Number(req.query.page ?? 1);
  const rawLimit = Number(req.query.limit ?? defaultLimit);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;
  const limitUncapped = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : defaultLimit;
  const limit = Math.min(limitUncapped, maxLimit);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

export function buildPaginationMeta(params: PaginationParams, total: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / params.limit));
  const page = Math.min(params.page, totalPages);
  return {
    page,
    limit: params.limit,
    total,
    totalPages,
  };
}

