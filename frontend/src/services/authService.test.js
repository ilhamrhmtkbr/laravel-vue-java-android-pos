
import { describe, it, expect, vi, beforeEach } from "vitest";

import {
    login,
    register,
    me,
    logout
} from "./authService.js";

// ============================================================
// MOCK CLIENT
// ============================================================

const {
    mockClient,
    mockLogoutRequest,
    mockResetSessionState
} = vi.hoisted(() => ({
    mockClient: {
        get: vi.fn(),
        post: vi.fn()
    },
    mockLogoutRequest: vi.fn(),
    mockResetSessionState: vi.fn()
}));

vi.mock("@/api/client.js", () => ({
    client: mockClient,
    logout: mockLogoutRequest,
    resetSessionState: mockResetSessionState
}));

// ============================================================
// TEST
// ============================================================

describe("authService.js", () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // --------------------------------------------------------
    // LOGIN
    // --------------------------------------------------------

    describe("login()", () => {

        it("should send login request with credentials", async () => {
            const credentials = {
                email: "admin@example.com",
                password: "password123"
            };

            const response = {
                data: {
                    message: "Login successful"
                }
            };

            mockClient.post.mockResolvedValue(response);

            const result = await login(credentials);

            expect(mockClient.post).toHaveBeenCalledWith(
                "/auth/login",
                credentials
            );

            expect(result).toEqual(response);

            expect(mockResetSessionState).toHaveBeenCalledOnce();
        });

        it("should propagate login error", async () => {
            const error = new Error("Invalid credentials");

            mockClient.post.mockRejectedValue(error);

            await expect(
                login({
                    email: "admin@example.com",
                    password: "wrong"
                })
            ).rejects.toThrow("Invalid credentials");

            expect(mockResetSessionState).not.toHaveBeenCalled();
        });

    });

    // --------------------------------------------------------
    // REGISTER
    // --------------------------------------------------------

    describe("register()", () => {

        it("should send register request with user data", async () => {
            const userData = {
                name: "Ilham",
                email: "ilham@example.com",
                password: "password123",
                password_confirmation: "password123"
            };

            const response = {
                data: {
                    message: "Registration successful"
                }
            };

            mockClient.post.mockResolvedValue(response);

            const result = await register(userData);

            expect(mockClient.post).toHaveBeenCalledWith(
                "/auth/register",
                userData
            );

            expect(result).toEqual(response);
        });

        it("should propagate register error", async () => {
            mockClient.post.mockRejectedValue(
                new Error("Email already exists")
            );

            await expect(
                register({
                    email: "ilham@example.com"
                })
            ).rejects.toThrow("Email already exists");
        });

    });

    // --------------------------------------------------------
    // ME
    // --------------------------------------------------------

    describe("me()", () => {

        it("should request authenticated user data", async () => {
            const response = {
                data: {
                    id: 1,
                    name: "Ilham",
                    email: "ilham@example.com"
                }
            };

            mockClient.get.mockResolvedValue(response);

            const result = await me();

            expect(mockClient.get).toHaveBeenCalledWith(
                "/auth/me"
            );

            expect(result).toEqual(response);
        });

        it("should propagate me request error", async () => {
            mockClient.get.mockRejectedValue(
                new Error("Unauthenticated")
            );

            await expect(
                me()
            ).rejects.toThrow("Unauthenticated");
        });

    });

    // --------------------------------------------------------
    // LOGOUT
    // --------------------------------------------------------

    describe("logout()", () => {

        it("should call logout request", async () => {
            mockLogoutRequest.mockResolvedValue({
                data: {
                    message: "Logout successful"
                }
            });

            const result = await logout();

            expect(mockLogoutRequest).toHaveBeenCalledOnce();

            expect(result).toEqual({
                data: {
                    message: "Logout successful"
                }
            });
        });

    });

});
