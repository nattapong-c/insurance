import { createShareToken, verifyShareToken } from "../share.token";

describe("share.token", () => {
    const secret = "test-pdf-link-secret-key-123456";

    it("creates and verifies a valid invoice token", () => {
        const now = 1_700_000_000_000;
        const { token, expiresAt } = createShareToken({ type: "invoice", id: "105" }, secret, 30, now);

        const verified = verifyShareToken(token, secret, now + 60_000);
        expect(verified).not.toBeNull();
        expect(verified?.t).toBe("invoice");
        expect(verified?.id).toBe("105");
        expect(new Date(expiresAt).getTime()).toBe(now + 30 * 60 * 1000);
    });

    it("rejects an expired token", () => {
        const now = 1_700_000_000_000;
        const { token } = createShareToken({ type: "quotation", id: "abc123" }, secret, 30, now);

        const verified = verifyShareToken(token, secret, now + 31 * 60 * 1000);
        expect(verified).toBeNull();
    });

    it("rejects a tampered token or wrong secret", () => {
        const now = 1_700_000_000_000;
        const { token } = createShareToken({ type: "invoice", id: "105" }, secret, 30, now);

        expect(verifyShareToken(token, "wrong-secret", now)).toBeNull();
        expect(verifyShareToken(`${token}x`, secret, now)).toBeNull();

        const [payloadPart, sigPart] = token.split(".");
        const tamperedPayload = Buffer.from(
            JSON.stringify({ t: "invoice", id: "999", exp: Math.floor(now / 1000) + 1800 })
        ).toString("base64url");
        expect(verifyShareToken(`${tamperedPayload}.${sigPart}`, secret, now)).toBeNull();
        expect(verifyShareToken(`${payloadPart}.`, secret, now)).toBeNull();
    });
});
