import request from "supertest";
import { createApp } from "../index";
import { loadConfig } from "../config";

const VALID_KEY = "a".repeat(32);

describe("mcp-server auth and config", () => {
    const app = createApp({
        mcpApiKey: VALID_KEY,
        insuranceApiUrl: "http://127.0.0.1:9999",
        serviceApiKey: "svc-key-123"
    });

    it("rejects MCP_API_KEY shorter than 32 chars", () => {
        expect(() =>
            loadConfig({
                MCP_API_KEY: "too-short",
                INSURANCE_API_URL: "http://localhost:3002",
                SERVICE_API_KEY: "svc"
            })
        ).toThrow(/at least 32 characters/);
    });

    it("allows GET /health without auth", async () => {
        const res = await request(app).get("/health");
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });
    });

    it("rejects POST /mcp without key with 401", async () => {
        const res = await request(app).post("/mcp").send({});
        expect(res.status).toBe(401);
    });

    it("rejects POST /mcp/:key with wrong key with 401", async () => {
        const res = await request(app).post("/mcp/wrong-key").send({});
        expect(res.status).toBe(401);
    });

    it("returns 405 for GET /mcp with valid Bearer key", async () => {
        const res = await request(app)
            .get("/mcp")
            .set("Authorization", `Bearer ${VALID_KEY}`);
        expect(res.status).toBe(405);
    });

    it("returns 405 for DELETE /mcp/:key with valid secret URL key", async () => {
        const res = await request(app).delete(`/mcp/${VALID_KEY}`);
        expect(res.status).toBe(405);
    });
});
