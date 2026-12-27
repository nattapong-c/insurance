import fs from "fs";
import puppeteer, { Browser } from "puppeteer-core";
import chromium from "@sparticuz/chromium";
import env from "../config_env";

const DEFAULT_EXECUTABLE_PATHS = [
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
];

const DEFAULT_LAUNCH_ARGS = [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage"
];

// Close idle browser on memory-constrained hosts (e.g. Render free tier 512 MB)
const IDLE_CLOSE_MS = 2 * 60 * 1000;

let browserPromise: Promise<Browser> | null = null;
let idleTimer: NodeJS.Timeout | null = null;

export interface LaunchConfig {
    executablePath: string;
    args: string[];
    source: "env" | "system" | "sparticuz";
}

export const resolveLaunchConfig = async (options?: {
    envExecutablePath?: string;
    existsSync?: (path: string) => boolean;
    getSparticuzPath?: () => Promise<string>;
    sparticuzArgs?: string[];
}): Promise<LaunchConfig> => {
    const envPath = options?.envExecutablePath ?? env.PUPPETEER_EXECUTABLE_PATH;
    if (envPath) {
        return {
            executablePath: envPath,
            args: DEFAULT_LAUNCH_ARGS,
            source: "env"
        };
    }

    const exists = options?.existsSync ?? fs.existsSync;
    const found = DEFAULT_EXECUTABLE_PATHS.find((candidate) => exists(candidate));
    if (found) {
        return {
            executablePath: found,
            args: DEFAULT_LAUNCH_ARGS,
            source: "system"
        };
    }

    const getSparticuz = options?.getSparticuzPath ?? (() => chromium.executablePath());
    const executablePath = await getSparticuz();
    const args = options?.sparticuzArgs ?? [...chromium.args, "--disable-dev-shm-usage"];

    return {
        executablePath,
        args,
        source: "sparticuz"
    };
};

const clearIdleTimer = () => {
    if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = null;
    }
};

export const closeBrowser = async (): Promise<void> => {
    clearIdleTimer();
    const pending = browserPromise;
    browserPromise = null;
    if (!pending) return;

    try {
        const browser = await pending;
        await browser.close();
    } catch {
        // Ignore close errors
    }
};

const scheduleIdleClose = () => {
    clearIdleTimer();
    idleTimer = setTimeout(() => {
        void closeBrowser();
    }, IDLE_CLOSE_MS);
    if (typeof idleTimer.unref === "function") {
        idleTimer.unref();
    }
};

const getBrowser = async (): Promise<Browser> => {
    clearIdleTimer();
    if (!browserPromise) {
        browserPromise = resolveLaunchConfig()
            .then(({ executablePath, args, source }) => {
                console.info(`[PDF] Launching Chromium from source=${source} path=${executablePath}`);
                return puppeteer.launch({
                    executablePath,
                    headless: true,
                    args
                });
            })
            .then((browser) => {
                browser.on("disconnected", () => {
                    clearIdleTimer();
                    browserPromise = null;
                });
                return browser;
            })
            .catch((err) => {
                clearIdleTimer();
                browserPromise = null;
                throw err;
            });
    }
    return browserPromise;
};

export interface PdfOptions {
    landscape?: boolean;
    scale?: number;
}

/**
 * Render an HTML string into an A4 PDF Buffer using headless Chromium.
 */
export const generatePdfBuffer = async (
    html: string,
    options: PdfOptions = {}
): Promise<Buffer> => {
    const browser = await getBrowser();
    const page = await browser.newPage();

    try {
        await page.setContent(html, { waitUntil: "load" });
        await page.evaluate("document.fonts.ready");
        const pdfBytes = await page.pdf({
            format: "A4",
            landscape: options.landscape ?? false,
            scale: options.scale ?? 1.22,
            printBackground: true
        });
        return Buffer.from(pdfBytes);
    } finally {
        await page.close().catch(() => {});
        scheduleIdleClose();
    }
};
