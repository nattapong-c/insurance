import fs from "fs";
import path from "path";
import mustache from "mustache";
import { Quotation, QuotationCustomer } from "./quotation.model";
import { generatePdfBuffer } from "../../utils/pdf";
import { formatNumber2Decimal } from "../../utils/number";

export const renderQuotationPdf = async (quotation: Quotation): Promise<Buffer> => {
    const customers = (quotation.customers as Array<QuotationCustomer>).map((c, index) => ({
        ...c,
        company_name: `${index + 1}. ${c.company_name}`,
        amount: formatNumber2Decimal(c.amount ?? 0),
        act_amount: c.act_amount ? formatNumber2Decimal(c.act_amount) : "",
        end_date: new Intl.DateTimeFormat("th-TH").format(c.end_date)
    }));

    const data = {
        issue_date: new Intl.DateTimeFormat("th-TH", { dateStyle: "long" })
            .format(quotation.issue_date)
            .split(" ")[1],
        customers,
        customer_info: {
            company_name: function () {
                return this.company_name;
            },
            plate_number: function () {
                return this.plate_number;
            },
            name: function () {
                return this.name;
            },
            insurance_amount: function () {
                return this.insurance_amount;
            },
            amount: function () {
                return this.amount;
            },
            act_amount: function () {
                return this.act_amount;
            },
            end_date: function () {
                return this.end_date;
            }
        }
    };

    const directory = path.join(__dirname, `../../../template/quotation.html`);
    const html = mustache.render(fs.readFileSync(directory, "utf8"), data);
    return generatePdfBuffer(html, { landscape: true });
};
