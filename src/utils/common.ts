import crypto from "crypto";
import { Request } from "express";

export const generateUUID = (): string => {
  return crypto.randomUUID();
};

export const getQueryPagination = (req: Request) => {
  const { page = 1, pageSize = 10 } = req.query || {};
  const pageToNumber = Number(page);
  const pageSizeToNumber = Number(pageSize);
  return { page: pageToNumber, pageSize: pageSizeToNumber };
};

export const getNeo4jPagination = (page: number, pageSize: number) => {
  const skip = (page - 1) * pageSize;
  const limit = pageSize;
  return { skip, limit };
};
