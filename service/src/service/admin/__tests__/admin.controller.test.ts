import { Request, Response } from "express";
import { login } from "../admin.controller";
import { User } from "../admin.model";
import { verifyFirebaseIdToken } from "../../../utils/firebase";
import { JWT } from "../../../utils/jwt";

jest.mock("../../../utils/firebase", () => ({
    verifyFirebaseIdToken: jest.fn()
}));

jest.mock("../admin.model", () => ({
    User: {
        getByEmail: jest.fn()
    }
}));

jest.mock("../../../utils/jwt", () => ({
    JWT: jest.fn().mockImplementation(() => ({
        jwtSign: jest.fn().mockReturnValue("mock-jwt-token"),
        jwtVerify: jest.fn()
    }))
}));

const createMockRes = () => {
    const res: Partial<Response> = {};
    res.status = jest.fn().mockReturnValue(res);
    res.send = jest.fn().mockReturnValue(res);
    return res as Response;
};

describe("admin.controller login", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("rejects raw email without idToken with 400", async () => {
        const req = { body: { email: "admin@example.com" } } as Request;
        const res = createMockRes();

        await login(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(verifyFirebaseIdToken).not.toHaveBeenCalled();
    });

    it("rejects invalid or expired idToken with 401", async () => {
        (verifyFirebaseIdToken as jest.Mock).mockRejectedValueOnce(new Error("invalid"));
        const req = { body: { idToken: "bad-token" } } as Request;
        const res = createMockRes();

        await login(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(User.getByEmail).not.toHaveBeenCalled();
    });

    it("rejects unverified email with 401", async () => {
        (verifyFirebaseIdToken as jest.Mock).mockResolvedValueOnce({
            uid: "u1",
            email: "admin@example.com",
            email_verified: false
        });
        const req = { body: { idToken: "token" } } as Request;
        const res = createMockRes();

        await login(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(User.getByEmail).not.toHaveBeenCalled();
    });

    it("rejects verified email not in user collection with 401", async () => {
        (verifyFirebaseIdToken as jest.Mock).mockResolvedValueOnce({
            uid: "u1",
            email: "stranger@example.com",
            email_verified: true
        });
        (User.getByEmail as jest.Mock).mockResolvedValueOnce(null);
        const req = { body: { idToken: "token" } } as Request;
        const res = createMockRes();

        await login(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns signed JWT for verified existing admin user", async () => {
        (verifyFirebaseIdToken as jest.Mock).mockResolvedValueOnce({
            uid: "u1",
            email: "admin@example.com",
            email_verified: true
        });
        (User.getByEmail as jest.Mock).mockResolvedValueOnce({
            email: "admin@example.com",
            role: "admin"
        });
        const req = { body: { idToken: "valid-token" } } as Request;
        const res = createMockRes();

        await login(req, res);

        expect(JWT).toHaveBeenCalledTimes(1);
        expect(res.send).toHaveBeenCalledWith({ data: { token: "mock-jwt-token" } });
    });
});
