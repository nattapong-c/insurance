import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { BackendClient } from "../backend";
import { runWithToolLogging } from "./result";

const customerInputSchema = {
    customer_id: z.string().optional().describe("MongoDB _id ของลูกค้า (ระบุเฉพาะกรณีแก้ไข)"),
    plate_number: z.string().optional().describe("เลขทะเบียนรถ (จำเป็นเมื่อสร้างใหม่)"),
    name: z.string().optional().describe("ชื่อลูกค้า / ผู้เอาประกัน (จำเป็นเมื่อสร้างใหม่)")
};

const companyInputSchema = {
    company_id: z.string().optional().describe("MongoDB _id ของบริษัทประกัน (ระบุเฉพาะกรณีแก้ไข)"),
    id_company: z.string().optional().describe("เลขประจำตัวผู้เสียภาษี / รหัสบริษัท (จำเป็นเมื่อสร้างใหม่)"),
    name: z.string().optional().describe("ชื่อบริษัทประกันภัย (จำเป็นเมื่อสร้างใหม่)"),
    address: z.string().optional().describe("ที่อยู่บริษัทประกันภัย (จำเป็นเมื่อสร้างใหม่)")
};

const invoiceInputSchema = {
    invoice_no: z.number().int().optional().describe("เลขที่ใบวางบิล (เว้นว่างให้ระบบรันเลขถัดไปอัตโนมัติ)"),
    plate_no: z.string().describe("เลขทะเบียนรถ"),
    customer_name: z.string().optional().describe("ชื่อลูกค้า (ใช้สร้างลูกค้าใหม่หากยังไม่มีทะเบียนนี้ในระบบ)"),
    insurance_receiver_id: z.string().describe("รหัส/เลขผู้เสียภาษีของบริษัทประกัน (id_company)"),
    company_name: z.string().optional().describe("ชื่อบริษัทประกัน (ใช้สร้างบริษัทใหม่หากยังไม่มีในระบบ)"),
    company_address: z.string().optional().describe("ที่อยู่บริษัทประกัน (ใช้สร้างบริษัทใหม่หากยังไม่มีในระบบ)"),
    issue_date: z.string().describe("วันที่ออกใบวางบิล (YYYY-MM-DD ค.ศ.)"),
    start_date: z.string().describe("วันเริ่มคุ้มครอง (YYYY-MM-DD ค.ศ.)"),
    end_date: z.string().describe("วันสิ้นสุดคุ้มครอง (YYYY-MM-DD ค.ศ.)"),
    insurance_type: z.string().describe("ประเภทประกัน เช่น ประเภท 1, ประเภท 2+, ประเภท 3"),
    insurance_amount: z.string().describe("ทุนประกัน เช่น 500,000"),
    insurance_no: z.string().describe("เลขที่กรมธรรม์"),
    act_no: z.string().optional().describe("เลขที่กรมธรรม์ พ.ร.บ. (ถ้ามี)"),
    amount: z.number().describe("เบี้ยประกันสุทธิ (ไม่รวม พ.ร.บ. อากร และ VAT)"),
    amount_act: z.number().optional().describe("เบี้ย พ.ร.บ. (ถ้ามี)"),
    amount_stamp: z.number().describe("ค่าอากรแสตมป์"),
    is_company: z.boolean().describe("true หากผู้เอาประกันเป็นนิติบุคคล (หัก ณ ที่จ่าย 1%), false สำหรับบุคคลธรรมดา")
};

const quotationCustomerItemSchema = z.object({
    company_id: z.string().describe("MongoDB _id ของบริษัทประกัน (จาก search_companies)"),
    customer_id: z.string().describe("MongoDB _id ของลูกค้า (จาก search_customers)"),
    insurance_amount: z.string().describe("ทุนประกัน เช่น 500,000"),
    amount: z.number().describe("เบี้ยประกัน"),
    act_amount: z.number().optional().describe("เบี้ย พ.ร.บ. (ถ้ามี)"),
    end_date: z.string().describe("วันสิ้นสุดคุ้มครอง (YYYY-MM-DD ค.ศ.)")
});

const quotationInputSchema = {
    quotation_id: z.string().optional().describe("MongoDB _id ของใบเสนอราคา (ระบุเฉพาะกรณีแก้ไข)"),
    issue_date: z.string().describe("วันที่ออกใบเสนอราคา (YYYY-MM-DD ค.ศ.)"),
    customers: z.array(quotationCustomerItemSchema).min(1).describe("รายการรถ/ความคุ้มครองอย่างน้อย 1 รายการ")
};

export const registerWriteTools = (server: McpServer, backend: BackendClient) => {
    // ===== PREVIEW TOOLS (read-only) =====
    server.tool(
        "preview_customer",
        "เตรียมสรุปและตรวจสอบข้อมูลลูกค้าก่อนบันทึกจริง (ยังไม่เขียนลงฐานข้อมูล)",
        customerInputSchema,
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("preview_customer", () => {
                const toolName = args.customer_id ? "propose_update_customer" : "propose_create_customer";
                return backend.proposeTool(toolName, args);
            })
    );

    server.tool(
        "preview_company",
        "เตรียมสรุปและตรวจสอบข้อมูลบริษัทประกันก่อนบันทึกจริง (ยังไม่เขียนลงฐานข้อมูล)",
        companyInputSchema,
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("preview_company", () => {
                const toolName = args.company_id ? "propose_update_company" : "propose_create_company";
                return backend.proposeTool(toolName, args);
            })
    );

    server.tool(
        "preview_invoice",
        "เตรียมสรุปใบวางบิลพร้อมคำนวณ VAT 7%, หัก ณ ที่จ่าย 1%, ยอดสุทธิ และคำเตือน (ยังไม่เขียนลงฐานข้อมูล) ต้องเรียกก่อน save_invoice เสมอ",
        invoiceInputSchema,
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("preview_invoice", () => backend.proposeTool("propose_upsert_invoice", args))
    );

    server.tool(
        "preview_quotation",
        "เตรียมสรุปใบเสนอราคาและตรวจสอบรายการลูกค้า/บริษัทก่อนบันทึกจริง (ยังไม่เขียนลงฐานข้อมูล) ต้องเรียกก่อน save_quotation เสมอ",
        quotationInputSchema,
        { readOnlyHint: true },
        async (args) =>
            runWithToolLogging("preview_quotation", () => backend.proposeTool("propose_upsert_quotation", args))
    );

    // ===== SAVE TOOLS (require explicit user confirmation before calling) =====
    server.tool(
        "save_customer",
        "บันทึกข้อมูลลูกค้าใหม่หรือแก้ไขลูกค้าเดิม — ต้องเรียก preview_customer และแสดงสรุปให้ผู้ใช้ยืนยันก่อนเรียกเสมอ",
        customerInputSchema,
        { readOnlyHint: false, destructiveHint: false },
        async (args) =>
            runWithToolLogging("save_customer", async () => {
                const toolName = args.customer_id ? "propose_update_customer" : "propose_create_customer";
                const proposal = await backend.proposeTool(toolName, args);
                return backend.executeAction({
                    type: proposal.type,
                    payload: proposal.payload,
                    prerequisiteActions: proposal.prerequisiteActions
                });
            })
    );

    server.tool(
        "save_company",
        "บันทึกข้อมูลบริษัทประกันใหม่หรือแก้ไขบริษัทเดิม — ต้องเรียก preview_company และแสดงสรุปให้ผู้ใช้ยืนยันก่อนเรียกเสมอ",
        companyInputSchema,
        { readOnlyHint: false, destructiveHint: false },
        async (args) =>
            runWithToolLogging("save_company", async () => {
                const toolName = args.company_id ? "propose_update_company" : "propose_create_company";
                const proposal = await backend.proposeTool(toolName, args);
                return backend.executeAction({
                    type: proposal.type,
                    payload: proposal.payload,
                    prerequisiteActions: proposal.prerequisiteActions
                });
            })
    );

    server.tool(
        "save_invoice",
        "บันทึกใบวางบิล (พร้อมสร้างลูกค้า/บริษัทใหม่อัตโนมัติหากยังไม่มี) และคืนลิงก์ดาวน์โหลด PDF ชั่วคราว — ต้องเรียก preview_invoice และให้ผู้ใช้ยืนยันก่อนเรียกเสมอ ถ้าเลขที่ซ้ำจะปฏิเสธจนกว่าจะส่ง allow_overwrite=true",
        {
            ...invoiceInputSchema,
            allow_overwrite: z
                .boolean()
                .optional()
                .describe("ตั้งเป็น true เฉพาะเมื่อผู้ใช้ยืนยันให้เขียนทับใบวางบิลเลขเดิม")
        },
        { readOnlyHint: false, destructiveHint: false },
        async (args) =>
            runWithToolLogging("save_invoice", async () => {
                const { allow_overwrite, ...invoiceArgs } = args;
                const proposal = await backend.proposeTool("propose_upsert_invoice", invoiceArgs);

                if (proposal.mode === "update" && !allow_overwrite) {
                    throw new Error(
                        `ใบวางบิลเลขที่ ${proposal.payload.invoice_no} มีอยู่ในระบบแล้ว หากต้องการแก้ไขทับใบเดิม กรุณาถามยืนยันผู้ใช้แล้วเรียกอีกครั้งพร้อม allow_overwrite=true`
                    );
                }

                const executed = await backend.executeAction({
                    type: proposal.type,
                    payload: proposal.payload,
                    prerequisiteActions: proposal.prerequisiteActions
                });

                let pdfLink = null;
                const savedInvoiceNo = executed?.data?.invoice_no ?? proposal.payload.invoice_no;
                if (savedInvoiceNo !== undefined && savedInvoiceNo !== null) {
                    try {
                        pdfLink = await backend.createPdfLink("invoice", savedInvoiceNo);
                    } catch {
                        pdfLink = null;
                    }
                }

                return {
                    ...executed,
                    pdf_link: pdfLink
                };
            })
    );

    server.tool(
        "save_quotation",
        "บันทึกใบเสนอราคาและคืนลิงก์ดาวน์โหลด PDF ชั่วคราว — ต้องเรียก preview_quotation และให้ผู้ใช้ยืนยันก่อนเรียกเสมอ",
        quotationInputSchema,
        { readOnlyHint: false, destructiveHint: false },
        async (args) =>
            runWithToolLogging("save_quotation", async () => {
                const proposal = await backend.proposeTool("propose_upsert_quotation", args);
                const executed = await backend.executeAction({
                    type: proposal.type,
                    payload: proposal.payload,
                    prerequisiteActions: proposal.prerequisiteActions
                });

                let pdfLink = null;
                const savedId = executed?.data?._id;
                if (savedId) {
                    try {
                        pdfLink = await backend.createPdfLink("quotation", String(savedId));
                    } catch {
                        pdfLink = null;
                    }
                }

                return {
                    ...executed,
                    pdf_link: pdfLink
                };
            })
    );
};
