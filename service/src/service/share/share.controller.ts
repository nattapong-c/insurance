import { Request, Response } from "express";
import env from "../../config_env";
import { Error400 } from "../../utils/error";
import { Invoice } from "../invoice/invoice.model";
import { renderInvoicePdf } from "../invoice/invoice.pdf";
import { Quotation } from "../quotation/quotation.model";
import { renderQuotationPdf } from "../quotation/quotation.pdf";
import { ShareDocType, createShareToken, verifyShareToken } from "./share.token";

const resolvePublicBaseUrl = (req: Request): string => {
    if (env.PUBLIC_BASE_URL) return env.PUBLIC_BASE_URL;
    return `${req.protocol}://${req.get("host")}`;
};

export const createPdfLink = async (req: Request, res: Response) => {
    const { type, id } = (req.body ?? {}) as { type?: ShareDocType; id?: string | number };
    if (type !== "invoice" && type !== "quotation") {
        throw new Error400("type must be 'invoice' or 'quotation'");
    }
    if (id === undefined || id === null || String(id).trim() === "") {
        throw new Error400("missing id");
    }
    if (!env.PDF_LINK_SECRET) {
        return res.status(503).send({ error: "PDF_LINK_SECRET is not configured" });
    }

    const normalizedId = String(id).trim();
    if (type === "invoice") {
        await Invoice.get(normalizedId);
    } else {
        await Quotation.get(normalizedId);
    }

    const { token, expiresAt } = createShareToken(
        { type, id: normalizedId },
        env.PDF_LINK_SECRET,
        env.PDF_LINK_TTL_MINUTES
    );
    const url = `${resolvePublicBaseUrl(req)}/api/share/pdf/${token}`;

    return res.send({
        data: {
            type,
            id: normalizedId,
            url,
            expires_at: expiresAt,
            ttl_minutes: env.PDF_LINK_TTL_MINUTES
        }
    });
};

export const downloadSharedPdf = async (req: Request, res: Response) => {
    const { token } = req.params;
    const payload = verifyShareToken(token, env.PDF_LINK_SECRET);
    if (!payload) {
        return res.status(403).send({ error: "ลิงก์ดาวน์โหลด PDF ไม่ถูกต้องหรือหมดอายุแล้ว" });
    }

    try {
        if (payload.t === "invoice") {
            const invoice = await Invoice.get(payload.id);
            const buffer = await renderInvoicePdf(invoice);
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", `inline; filename="invoice-${invoice.invoice_no}.pdf"`);
            res.setHeader("Cache-Control", "no-store");
            return res.send(buffer);
        }

        const quotation = await Quotation.get(payload.id);
        const buffer = await renderQuotationPdf(quotation);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `inline; filename="quotation-${payload.id}.pdf"`);
        res.setHeader("Cache-Control", "no-store");
        return res.send(buffer);
    } catch (err) {
        return res.status(400).send({ error: `create pdf error : ${err}` });
    }
};
