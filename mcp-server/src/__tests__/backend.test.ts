import { BackendClient, BackendError } from "../backend";

describe("BackendClient", () => {
    const originalFetch = global.fetch;

    afterEach(() => {
        global.fetch = originalFetch;
    });

    it("sends X-Service-Key header and unwraps data from readTool", async () => {
        const mockFetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ data: { total: 1, items: [{ plate_number: "กข 1234" }] } })
        });
        global.fetch = mockFetch as any;

        const client = new BackendClient({
            baseUrl: "http://example.test",
            serviceApiKey: "svc-secret"
        });
        const result = await client.readTool("search_customers", { keyword: "กข" });

        expect(result.total).toBe(1);
        expect(mockFetch).toHaveBeenCalledWith(
            "http://example.test/api/ai/tools/read",
            expect.objectContaining({
                method: "POST",
                headers: expect.objectContaining({
                    "X-Service-Key": "svc-secret"
                })
            })
        );
    });

    it("retries once on 503 and succeeds", async () => {
        const mockFetch = jest
            .fn()
            .mockResolvedValueOnce({
                ok: false,
                status: 503,
                text: async () => JSON.stringify({ error: "waking up" })
            })
            .mockResolvedValueOnce({
                ok: true,
                status: 200,
                text: async () => JSON.stringify({ data: { next_invoice_no: 201 } })
            });
        global.fetch = mockFetch as any;

        const client = new BackendClient({
            baseUrl: "http://example.test",
            serviceApiKey: "svc-secret"
        });
        const result = await client.readTool("get_next_invoice_no");

        expect(result.next_invoice_no).toBe(201);
        expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it("throws BackendError on 400 without retrying", async () => {
        const mockFetch = jest.fn().mockResolvedValue({
            ok: false,
            status: 400,
            text: async () => JSON.stringify({ error: "invalid read tool" })
        });
        global.fetch = mockFetch as any;

        const client = new BackendClient({
            baseUrl: "http://example.test",
            serviceApiKey: "svc-secret"
        });

        await expect(client.readTool("bad_tool")).rejects.toThrow(BackendError);
        expect(mockFetch).toHaveBeenCalledTimes(1);
    });
});
