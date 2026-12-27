import dotenv from "dotenv";

dotenv.config();

export interface McpConfig {
    port: number;
    mcpApiKey: string;
    insuranceApiUrl: string;
    serviceApiKey: string;
    backendTimeoutMs: number;
}

export const loadConfig = (env: NodeJS.ProcessEnv = process.env): McpConfig => {
    const port = Number(env.PORT || 3003);
    const mcpApiKey = (env.MCP_API_KEY ?? "").trim();
    const insuranceApiUrl = (env.INSURANCE_API_URL ?? "").trim().replace(/\/+$/, "");
    const serviceApiKey = (env.SERVICE_API_KEY ?? "").trim();
    const backendTimeoutMs = Number(env.BACKEND_TIMEOUT_MS || 90_000);

    if (mcpApiKey.length < 32) {
        throw new Error("MCP_API_KEY must be set and at least 32 characters long");
    }
    if (!insuranceApiUrl) {
        throw new Error("INSURANCE_API_URL must be set");
    }
    if (!serviceApiKey) {
        throw new Error("SERVICE_API_KEY must be set");
    }

    return {
        port: Number.isNaN(port) ? 3003 : port,
        mcpApiKey,
        insuranceApiUrl,
        serviceApiKey,
        backendTimeoutMs: Number.isNaN(backendTimeoutMs) ? 90_000 : backendTimeoutMs
    };
};
