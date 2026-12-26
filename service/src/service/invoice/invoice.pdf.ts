import fs from "fs";
import path from "path";
import mustache from "mustache";
import { Invoice } from "./invoice.model";
import { generatePdfBuffer } from "../../utils/pdf";
import { convertToThaiDate } from "../../utils/date";
import { formatNumber2Decimal } from "../../utils/number";

export const renderInvoicePdf = async (invoice: Invoice): Promise<Buffer> => {
    const invoiceData = {
        customer_name: invoice.customer_name,
        invoice_no: invoice.invoice_no,
        issue_date: convertToThaiDate(invoice.issue_date ?? new Date()),
        insurance_type: invoice.insurance_type,
        insurance_amount: invoice.insurance_amount,
        insurance_receiver: invoice.insurance_receiver,
        insurance_no: invoice.insurance_no,
        act_no: invoice.act_no ? invoice.act_no : "",
        plate_no: invoice.plate_no,
        amount: formatNumber2Decimal(invoice.amount ?? 0),
        amount_act: invoice.amount_act ? formatNumber2Decimal(invoice.amount_act) : "",
        amount_stamp: formatNumber2Decimal(invoice.amount_stamp ?? 0),
        total_amount_1: formatNumber2Decimal(invoice.total_amount_1 ?? 0),
        vat_7: formatNumber2Decimal(invoice.vat_7 ?? 0),
        total_amount_2: formatNumber2Decimal(invoice.total_amount_2 ?? 0),
        vat_at_paid: invoice.vat_at_paid ? formatNumber2Decimal(invoice.vat_at_paid) : "",
        total_amount_3: formatNumber2Decimal(invoice.total_amount_3 ?? 0),
        start_date: convertToThaiDate(invoice.start_date ?? new Date()),
        end_date: convertToThaiDate(invoice.end_date ?? new Date()),
        company_name: invoice.insurance_receiver,
        company_address: invoice.company_address,
        company_id: invoice.company_id
    };

    const directory = path.join(__dirname, `../../../template/invoice.html`);
    const html = mustache.render(fs.readFileSync(directory, "utf8"), invoiceData);
    return generatePdfBuffer(html, { landscape: false });
};
