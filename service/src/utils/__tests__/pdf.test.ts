jest.mock("puppeteer-core", () => ({
    __esModule: true,
    default: { launch: jest.fn() }
}));
jest.mock("@sparticuz/chromium", () => ({
    __esModule: true,
    default: {
        executablePath: jest.fn(),
        args: ["--no-sandbox"]
    }
}));

import { resolveLaunchConfig } from "../pdf";

describe("pdf.resolveLaunchConfig", () => {
    it("prefers PUPPETEER_EXECUTABLE_PATH when set", async () => {
        const getSparticuzPath = jest.fn().mockResolvedValue("/tmp/chromium");
        const config = await resolveLaunchConfig({
            envExecutablePath: "/custom/chrome",
            existsSync: () => true,
            getSparticuzPath
        });

        expect(config.source).toBe("env");
        expect(config.executablePath).toBe("/custom/chrome");
        expect(getSparticuzPath).not.toHaveBeenCalled();
    });

    it("uses system Chromium when env path is empty and system binary exists", async () => {
        const getSparticuzPath = jest.fn().mockResolvedValue("/tmp/chromium");
        const config = await resolveLaunchConfig({
            envExecutablePath: "",
            existsSync: (p) => p === "/usr/bin/chromium",
            getSparticuzPath
        });

        expect(config.source).toBe("system");
        expect(config.executablePath).toBe("/usr/bin/chromium");
        expect(getSparticuzPath).not.toHaveBeenCalled();
    });

    it("falls back to @sparticuz/chromium when no env or system binary exists", async () => {
        const getSparticuzPath = jest.fn().mockResolvedValue("/tmp/sparticuz-chromium");
        const config = await resolveLaunchConfig({
            envExecutablePath: "",
            existsSync: () => false,
            getSparticuzPath,
            sparticuzArgs: ["--no-sandbox", "--single-process"]
        });

        expect(config.source).toBe("sparticuz");
        expect(config.executablePath).toBe("/tmp/sparticuz-chromium");
        expect(config.args).toEqual(["--no-sandbox", "--single-process"]);
        expect(getSparticuzPath).toHaveBeenCalledTimes(1);
    });
});
