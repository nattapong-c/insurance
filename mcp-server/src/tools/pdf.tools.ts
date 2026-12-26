import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { BackendClient } from "../backend";
import { runWithToolLogging } from "./result";

export const registerPdfTools = (server: McpServer, backend: BackendClient) => {
    server.tool(
        "get_invoice_pdf_link",
        "สร้างลิงก์ดาวน์โหลด PDF ใบวางบิลแบบชั่วคราว (เปิดบนมือถือได้โดยไม่ต้อง login หมดอายุใน 30 นาที)",
        {
            invoice_no: z.number().int().describe("เลขที่ใบวางบิล")
        },
        { readOnlyHint: true },
        async ({ invoice_no }) =>
            runWithToolLogging("get_invoice_pdf_link", () =>
                backend.createPdfLink("invoice", invoice_no)
            )
    );

    server.tool(
        "get_quotation_pdf_link",
        "สร้างลิงก์ดาวน์โหลด PDF ใบเสนอราคาแบบชั่วคราว (เปิดบนมือถือได้โดยไม่ต้อง login หมดอายุใน 30 นาที)",
        {
            quotation_id: z.string().describe("MongoDB _id ของใบเสนอราคา")
        },
        { readOnlyHint: true },
        async ({ quotation_id }) =>
            runWithToolLogging("get_quotation_pdf_link", () =>
                backend.createPdfLink("quotation", quotation_id)
            )
    );
};
