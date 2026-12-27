import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { BackendClient } from "../backend";
import { runWithToolLogging } from "./result";

export const registerReadTools = (server: McpServer, backend: BackendClient) => {
    server.tool(
        "search_customers",
        "ค้นหาข้อมูลลูกค้าจากชื่อลูกค้าหรือเลขทะเบียนรถ (เว้น keyword ว่างเพื่อดึงรายการล่าสุด)",
        {
            keyword: z.string().optional().describe("ชื่อลูกค้าหรือเลขทะเบียนรถ"),
            limit: z.number().int().min(1).max(50).optional().describe("จำนวนผลลัพธ์สูงสุด (ค่าเริ่มต้น 20)")
        },
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("search_customers", () => backend.readTool("search_customers", args))
    );

    server.tool(
        "search_companies",
        "ค้นหาข้อมูลบริษัทประกันภัยจากชื่อบริษัทหรือเลขประจำตัวผู้เสียภาษี (id_company)",
        {
            keyword: z.string().optional().describe("ชื่อบริษัทประกันหรือเลขผู้เสียภาษี"),
            limit: z.number().int().min(1).max(50).optional().describe("จำนวนผลลัพธ์สูงสุด (ค่าเริ่มต้น 20)")
        },
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("search_companies", () => backend.readTool("search_companies", args))
    );

    server.tool(
        "search_invoices",
        "ค้นหารายการใบวางบิลตามทะเบียนรถ ชื่อลูกค้า เลขที่ใบวางบิล เลขกรมธรรม์ หรือช่วงวันที่ออกบิล",
        {
            plate_no: z.string().optional().describe("เลขทะเบียนรถ"),
            customer_name: z.string().optional().describe("ชื่อลูกค้า"),
            invoice_no: z.number().int().optional().describe("เลขที่ใบวางบิล"),
            insurance_no: z.string().optional().describe("เลขที่กรมธรรม์"),
            from_date: z.string().optional().describe("วันที่เริ่มต้น (YYYY-MM-DD ค.ศ.)"),
            to_date: z.string().optional().describe("วันที่สิ้นสุด (YYYY-MM-DD ค.ศ.)"),
            limit: z.number().int().min(1).max(50).optional().describe("จำนวนผลลัพธ์สูงสุด (ค่าเริ่มต้น 20)")
        },
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("search_invoices", () => backend.readTool("search_invoices", args))
    );

    server.tool(
        "get_invoice_detail",
        "ดึงรายละเอียดครบทุกฟิลด์ของใบวางบิลตามเลขที่ใบวางบิล (invoice_no)",
        {
            invoice_no: z.number().int().describe("เลขที่ใบวางบิล")
        },
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("get_invoice_detail", () => backend.readTool("get_invoice_detail", args))
    );

    server.tool(
        "get_next_invoice_no",
        "ดึงเลขที่ใบวางบิลถัดไปที่ยังไม่ถูกใช้ (latest + 1)",
        {},
        { readOnlyHint: true },
        async () => runWithToolLogging("get_next_invoice_no", () => backend.readTool("get_next_invoice_no", {}))
    );

    server.tool(
        "search_quotations",
        "ค้นหารายการใบเสนอราคาตามปี (ค.ศ.) หรือเลขทะเบียนรถ",
        {
            year: z.number().int().optional().describe("ปี ค.ศ. เช่น 2026"),
            plate_number: z.string().optional().describe("เลขทะเบียนรถ"),
            limit: z.number().int().min(1).max(50).optional().describe("จำนวนผลลัพธ์สูงสุด (ค่าเริ่มต้น 15)")
        },
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("search_quotations", () => backend.readTool("search_quotations", args))
    );

    server.tool(
        "get_dashboard_overview",
        "ดึงข้อมูลภาพรวมของระบบ (จำนวนลูกค้า บริษัทประกัน ใบวางบิล เลขที่ล่าสุด และใบเสนอราคา)",
        {},
        { readOnlyHint: true },
        async () =>
            runWithToolLogging("get_dashboard_overview", () =>
                backend.readTool("get_dashboard_overview", {})
            )
    );

    server.tool(
        "get_expiring_policies",
        "ค้นหาใบวางบิลที่กรมธรรม์กำลังจะหมดอายุภายใน N วันข้างหน้า (เรียงจากใกล้หมดอายุที่สุด)",
        {
            days_ahead: z
                .number()
                .int()
                .min(1)
                .max(365)
                .optional()
                .describe("จำนวนวันล่วงหน้าจากวันนี้ (ค่าเริ่มต้น 30, สูงสุด 365)"),
            limit: z.number().int().min(1).max(50).optional().describe("จำนวนผลลัพธ์สูงสุด (ค่าเริ่มต้น 20)")
        },
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("get_expiring_policies", () =>
                backend.readTool("get_expiring_policies", args)
            )
    );
};
