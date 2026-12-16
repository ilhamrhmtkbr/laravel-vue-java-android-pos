import {
    client,
    logout as logoutRequest,
    resetSessionState
} from '@/api/client.js'

export async function login(data) {
    const response = await client.post("/auth/login", data);

    resetSessionState();

    return response;
}

export async function register(data) {
    return client.post("/auth/register", data);
}

export async function me() {
    return client.get("/auth/me");
}

export async function logout() {
    return logoutRequest();
}