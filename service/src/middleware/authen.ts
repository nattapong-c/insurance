import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import env from "../config_env";
import { JWT } from "../utils/jwt";

const timingSafeMatch = (provided: string, expected: string): boolean => {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(new Uint8Array(a), new Uint8Array(b));
};

export const handleToken = (req: Request, res: Response, next: NextFunction) => {
  const serviceKeyHeader = req.headers["x-service-key"];
  if (serviceKeyHeader !== undefined) {
    const provided = Array.isArray(serviceKeyHeader) ? serviceKeyHeader[0] : serviceKeyHeader;
    if (!env.SERVICE_API_KEY || !provided || !timingSafeMatch(provided, env.SERVICE_API_KEY)) {
      return res.status(401).send({ error: "unauthorized" });
    }
    return next();
  }

  let token = req.headers.authorization;
  if (!token) return res.status(401).send({ error: "unauthorized" });
  token = token.substring(7);
  try {
    const data = new JWT().jwtVerify(token) as { role: string };
    if (data.role !== "admin") return res.status(401).send({ error: "unauthorized" });
  } catch (error) {
    return res.status(401).send({ error: "token expired" });
  }
  next();
};
