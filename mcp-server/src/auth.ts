import crypto from "crypto";
import { NextFunction, Request, Response } from "express";

export const timingSafeMatch = (provided: string, expected: string): boolean => {
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(new Uint8Array(a), new Uint8Array(b));
};

export const extractPresentedKey = (req: Request): string | null => {
    if (typeof req.params.key === "string" && req.params.key.length > 0) {
        return req.params.key;
    }
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string" && authHeader.toLowerCase().startsWith("bearer ")) {
        const token = authHeader.slice(7).trim();
        return token.length > 0 ? token : null;
    }
    return null;
};

export const createMcpAuthMiddleware = (expectedKey: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const presented = extractPresentedKey(req);
        if (!presented || !timingSafeMatch(presented, expectedKey)) {
            return res.status(401).json({ error: "unauthorized" });
        }
        next();
    };
};
