export interface BackendClientOptions {
    baseUrl: string;
    serviceApiKey: string;
    timeoutMs?: number;
}

export class BackendError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.name = "BackendError";
        this.status = status;
    }
}

const RETRYABLE_STATUS = new Set([502, 503, 504]);

export class BackendClient {
    private readonly baseUrl: string;
    private readonly serviceApiKey: string;
    private readonly timeoutMs: number;
    private lastWakeAt = 0;

    constructor(options: BackendClientOptions) {
        this.baseUrl = options.baseUrl.replace(/\/+$/, "");
        this.serviceApiKey = options.serviceApiKey;
        this.timeoutMs = options.timeoutMs ?? 90_000;
    }

    /**
     * Fire-and-forget ping to wake a sleeping Render free-tier backend in parallel.
     */
    wakeIfIdle(): void {
        const now = Date.now();
        if (now - this.lastWakeAt < 60_000) return;
        this.lastWakeAt = now;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5_000);
        fetch(`${this.baseUrl}/health`, { signal: controller.signal })
            .catch(() => {})
            .finally(() => clearTimeout(timer));
    }

    async post<T = any>(path: string, body: Record<string, unknown>): Promise<T> {
        const url = `${this.baseUrl}${path}`;
        let lastErr: unknown;

        for (let attempt = 0; attempt < 2; attempt++) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), this.timeoutMs);

            try {
                const res = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Service-Key": this.serviceApiKey
                    },
                    body: JSON.stringify(body),
                    signal: controller.signal
                });

                const text = await res.text();
                let parsed: any = null;
                try {
                    parsed = text ? JSON.parse(text) : null;
                } catch {
                    parsed = null;
                }

                if (!res.ok) {
                    if (attempt === 0 && RETRYABLE_STATUS.has(res.status)) {
                        lastErr = new BackendError(
                            parsed?.error || `Backend temporarily unavailable (${res.status})`,
                            res.status
                        );
                        continue;
                    }
                    const msg =
                        parsed?.error ||
                        parsed?.message ||
                        `Backend request failed (${res.status})`;
                    throw new BackendError(msg, res.status);
                }

                return parsed as T;
            } catch (err: any) {
                if (err instanceof BackendError) {
                    throw err;
                }
                lastErr = err;
                if (attempt === 0) {
                    continue;
                }
                const message =
                    err?.name === "AbortError"
                        ? "หมดเวลาเชื่อมต่อกับระบบหลังบ้าน (Render อาจกำลังตื่นจาก sleep กรุณาลองอีกครั้ง)"
                        : `ไม่สามารถเชื่อมต่อกับระบบหลังบ้านได้: ${err?.message || err}`;
                throw new BackendError(message, 502);
            } finally {
                clearTimeout(timer);
            }
        }

        throw lastErr instanceof BackendError
            ? lastErr
            : new BackendError("ไม่สามารถเชื่อมต่อกับระบบหลังบ้านได้", 502);
    }

    async readTool<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
        const res = await this.post<{ data: T }>("/api/ai/tools/read", { name, args });
        return res.data;
    }

    async proposeTool<T = any>(name: string, args: Record<string, unknown>): Promise<T> {
        const res = await this.post<{ data: T }>("/api/ai/tools/propose", { name, args });
        return res.data;
    }

    async executeAction<T = any>(input: {
        type: string;
        payload: Record<string, unknown>;
        prerequisiteActions?: Array<Record<string, unknown>>;
    }): Promise<T> {
        return this.post<T>("/api/ai/execute", input);
    }

    async createPdfLink(type: "invoice" | "quotation", id: string | number): Promise<{
        type: string;
        id: string;
        url: string;
        expires_at: string;
        ttl_minutes: number;
    }> {
        const res = await this.post<{
            data: {
                type: string;
                id: string;
                url: string;
                expires_at: string;
                ttl_minutes: number;
            };
        }>("/api/share/pdf-link", { type, id: String(id) });
        return res.data;
    }
}
