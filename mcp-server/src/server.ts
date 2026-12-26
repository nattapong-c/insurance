import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BackendClient } from "./backend";
import { registerReadTools } from "./tools/read.tools";
import { registerWriteTools } from "./tools/write.tools";
import { registerPdfTools } from "./tools/pdf.tools";

export const SERVER_INSTRUCTIONS = `คุณคือผู้ช่วยจัดการระบบใบวางบิลและใบเสนอราคาประกันภัย (Insurance Hub)

กติกาสำคัญ:
1. ก่อนตอบคำถามเกี่ยวกับข้อมูลลูกค้า บริษัท ใบวางบิล ใบเสนอราคา หรือกรมธรรม์ใกล้หมดอายุ ให้เรียก Read Tools เสมอ ห้ามเดาข้อมูลเอง
2. ไม่มีสิทธิ์ลบข้อมูลใดๆ หากผู้ใช้สั่งลบ ให้แจ้งว่าต้องไปลบในหน้าเว็บเท่านั้น
3. ก่อนเรียก save_customer, save_company, save_invoice หรือ save_quotation ต้องเรียก preview_* ที่ตรงกันก่อนเสมอ แสดงสรุปข้อมูลและยอดเงินจริงจากระบบให้ผู้ใช้ตรวจสอบ และรอให้ผู้ใช้ยืนยันก่อนจึงจะเรียก save_*
4. เมื่ออ่านรูปภาพหรือ PDF กรมธรรม์:
   - แปลงวันที่ พ.ศ. เป็น ค.ศ. รูปแบบ YYYY-MM-DD (ลบ 543 จากปี พ.ศ.)
   - แยก "เบี้ยประกันสุทธิ (amount)" ออกจาก "เบี้ย พ.ร.บ. (amount_act)" และ "ค่าอากรแสตมป์ (amount_stamp)" ห้ามนำยอดรวม VAT มาใส่ใน amount
   - ระบุ is_company = true เฉพาะกรณีนิติบุคคล/บริษัท/หจก. (หัก ณ ที่จ่าย 1%) และ false สำหรับบุคคลธรรมดา
   - หากข้อมูลสำคัญไม่ชัดเจน ให้ถามผู้ใช้ก่อน
5. การสร้าง/แก้ไขใบเสนอราคา ต้องใช้ MongoDB _id ของลูกค้าและบริษัทจาก search_customers และ search_companies
6. ตอบเป็นภาษาไทยที่สุภาพ กระชับ ชัดเจน และแนบลิงก์ดาวน์โหลด PDF ชั่วคราวให้ผู้ใช้เสมอเมื่อออกเอกสาร`;

export const createInsuranceMcpServer = (backend: BackendClient): McpServer => {
    const server = new McpServer(
        {
            name: "insurance-hub",
            version: "1.0.0"
        },
        {
            instructions: SERVER_INSTRUCTIONS
        }
    );

    registerReadTools(server, backend);
    registerWriteTools(server, backend);
    registerPdfTools(server, backend);

    return server;
};
