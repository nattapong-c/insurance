import crypto from "crypto";

export type ShareDocType = "invoice" | "quotation";

export interface ShareTokenPayload {
    t: ShareDocType;
    id: string;
    exp: number; // unix epoch seconds
}

const base64UrlEncode = (value: string): string =>
    Buffer.from(value, "utf8").toString("base64url");

const base64UrlDecode = (value: string): string =>
    Buffer.from(value, "base64url").toString("utf8");

const signPart = (encodedPayload: string, secret: string): string =>
    crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");

export const createShareToken = (
    payload: { type: ShareDocType; id: string },
    secret: string,
    ttlMinutes: number,
    nowMs: number = Date.now()
): { token: string; expiresAt: string } => {
    if (!secret) {
        throw new Error("PDF_LINK_SECRET is not configured");
    }
    const expSeconds = Math.floor(nowMs / 1000) + Math.max(1, ttlMinutes) * 60;
    const data: ShareTokenPayload = {
        t: payload.type,
        id: String(payload.id),
        exp: expSeconds
    };
    const encoded = base64UrlEncode(JSON.stringify(data));
    const sig = signPart(encoded, secret);
    return {
        token: `${encoded}.${sig}`,
        expiresAt: new Date(expSeconds * 1000).toISOString()
    };
};

export const verifyShareToken = (
    token: string,
    secret: string,
    nowMs: number = Date.now()
): ShareTokenPayload | null => {
    if (!secret || !token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [encoded, providedSig] = parts;
    if (!encoded || !providedSig) return null;

    const expectedSig = signPart(encoded, secret);
    const providedBuf = Buffer.from(providedSig);
    const expectedBuf = Buffer.from(expectedSig);
    if (providedBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(new Uint8Array(providedBuf), new Uint8Array(expectedBuf))) return null;

    try {
        const decoded = JSON.parse(base64UrlDecode(encoded)) as Partial<ShareTokenPayload>;
        if ((decoded.t !== "invoice" && decoded.t !== "quotation") || !decoded.id || typeof decoded.exp !== "number") {
            return null;
        }
        const nowSeconds = Math.floor(nowMs / 1000);
        if (decoded.exp < nowSeconds) {
            return null;
        }
        return {
            t: decoded.t,
            id: String(decoded.id),
            exp: decoded.exp
        };
    } catch {
        return null;
    }
};
