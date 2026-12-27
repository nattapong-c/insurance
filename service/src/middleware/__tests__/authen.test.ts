import { NextFunction, Request, Response } from "express";
import env from "../../config_env";
import { handleToken } from "../authen";

const createMockRes = () => {
    const res: Partial<Response> = {};
    res.status = jest.fn().mockReturnValue(res);
    res.send = jest.fn().mockReturnValue(res);
    return res as Response;
};

describe("handleToken middleware", () => {
    const originalServiceKey = env.SERVICE_API_KEY;

    afterEach(() => {
        env.SERVICE_API_KEY = originalServiceKey;
    });

    it("allows valid X-Service-Key when configured", () => {
        env.SERVICE_API_KEY = "super-secret-service-key-1234567890";
        const req = { headers: { "x-service-key": env.SERVICE_API_KEY } } as unknown as Request;
        const res = createMockRes();
        const next = jest.fn() as NextFunction;

        handleToken(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
    });

    it("rejects wrong X-Service-Key with 401", () => {
        env.SERVICE_API_KEY = "super-secret-service-key-1234567890";
        const req = { headers: { "x-service-key": "wrong-key" } } as unknown as Request;
        const res = createMockRes();
        const next = jest.fn() as NextFunction;

        handleToken(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    it("rejects X-Service-Key when SERVICE_API_KEY is not configured", () => {
        env.SERVICE_API_KEY = "";
        const req = { headers: { "x-service-key": "anything" } } as unknown as Request;
        const res = createMockRes();
        const next = jest.fn() as NextFunction;

        handleToken(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });

    it("rejects request with neither X-Service-Key nor Authorization", () => {
        const req = { headers: {} } as Request;
        const res = createMockRes();
        const next = jest.fn() as NextFunction;

        handleToken(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });
});
