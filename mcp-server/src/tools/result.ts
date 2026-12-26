export const jsonResult = (data: unknown) => ({
    content: [
        {
            type: "text" as const,
            text: JSON.stringify(data, null, 2)
        }
    ]
});

export const errorResult = (message: string) => ({
    isError: true,
    content: [
        {
            type: "text" as const,
            text: message
        }
    ]
});

export const runWithToolLogging = async (
    toolName: string,
    fn: () => Promise<unknown>
) => {
    const start = Date.now();
    try {
        const result = await fn();
        console.info(`[MCP] tool=${toolName} status=ok ms=${Date.now() - start}`);
        return jsonResult(result);
    } catch (err: any) {
        const msg = err?.message || "เกิดข้อผิดพลาดในการเรียกใช้เครื่องมือ";
        console.warn(`[MCP] tool=${toolName} status=error ms=${Date.now() - start} msg=${msg}`);
        return errorResult(msg);
    }
};
