import { Request, Response } from "express";
import { Invoice, InvoiceQuery } from "./invoice.model";
import { renderInvoicePdf } from "./invoice.pdf";

export const getInvoices = async (req: Request, res: Response) => {
    const query = req.query as InvoiceQuery;
    const response = await Invoice.getList(query);
    res.send(response);
};

const exportPDF = async (res: Response, invoice: Invoice) => {
    try {
        const buffer = await renderInvoicePdf(invoice);
        res.setHeader("Content-Type", "application/pdf");
        return res.send(buffer);
    } catch (err) {
        return res.status(400).send({ error: `create pdf error : ${err}` });
    }
};

export const upsertInvoiceAndExport = async (req: Request, res: Response) => {
    const invoice = await Invoice.upsert(req.body);
    if (!invoice) return res.status(400).send({ error: "create invoice failed" });
    return exportPDF(res, invoice);
};

export const deleteInvoice = async (req: Request, res: Response) => {
    const id_list = req.query.id_list as string[];
    if (!id_list) return res.status(400).send("missing id_list");
    var idList: string[] = Array.isArray(id_list) ? id_list : [id_list];
    const response = await Invoice.delete(idList);
    res.send(response);
};

export const exportInvoice = async (req: Request, res: Response) => {
    const { invoiceNumber } = req.params;
    const invoice = await Invoice.get(invoiceNumber);
    return exportPDF(res, invoice);
};

export const getInvoiceOverview = async (req: Request, res: Response): Promise<any> => {
    const data = await Invoice.info();
    return res.send({
        message: "get info success",
        data
    });
};