import express, { Request, Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { loadConfig } from "./config";
import { createMcpAuthMiddleware } from "./auth";
import { BackendClient } from "./backend";
import { createInsuranceMcpServer } from "./server";

export const createApp = (config: {
    mcpApiKey: string;
    insuranceApiUrl: string;
    serviceApiKey: string;
    backendTimeoutMs?: number;
}) => {
    const app = express();
    const backend = new BackendClient({
        baseUrl: config.insuranceApiUrl,
        serviceApiKey: config.serviceApiKey,
        timeoutMs: config.backendTimeoutMs
    });

    app.use(helmet());
    app.use(express.json({ limit: "1mb" }));

    app.get("/health", (_req: Request, res: Response) => {
        res.json({ ok: true });
    });

    const mcpRateLimiter = rateLimit({
        windowMs: 60 * 1000,
        max: 60,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: "too many requests" }
    });

    const authMiddleware = createMcpAuthMiddleware(config.mcpApiKey);

    const handleMcpPost = async (req: Request, res: Response) => {
        // Wake sleeping free-tier backend in parallel with MCP handshake/tool handling
        backend.wakeIfIdle();

        const server = createInsuranceMcpServer(backend);
        const transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined
        });

        res.on("close", () => {
            transport.close().catch(() => {});
            server.close().catch(() => {});
        });

        try {
            await server.connect(transport);
            await transport.handleRequest(req, res, req.body);
        } catch (err: any) {
            console.error("[MCP] transport error:", err?.message || err);
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: "2.0",
                    error: { code: -32603, message: "Internal server error" },
                    id: null
                });
            }
        }
    };

    const handleMethodNotAllowed = (_req: Request, res: Response) => {
        res.status(405).json({ error: "method not allowed" });
    };

    // Never log raw URL path containing the secret key
    app.post("/mcp/:key", mcpRateLimiter, authMiddleware, handleMcpPost);
    app.post("/mcp", mcpRateLimiter, authMiddleware, handleMcpPost);
    app.get("/mcp/:key", authMiddleware, handleMethodNotAllowed);
    app.get("/mcp", authMiddleware, handleMethodNotAllowed);
    app.delete("/mcp/:key", authMiddleware, handleMethodNotAllowed);
    app.delete("/mcp", authMiddleware, handleMethodNotAllowed);

    app.use((_req: Request, res: Response) => {
        res.status(404).json({ error: "not found" });
    });

    return app;
};

if (require.main === module) {
    const config = loadConfig();
    const app = createApp(config);
    app.listen(config.port, () => {
        console.info(`insurance-mcp server listening on port ${config.port}`);
    });
}
