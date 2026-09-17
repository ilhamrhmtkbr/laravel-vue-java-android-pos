import { useApi } from "@/composables/useApi";

const api = useApi();

export async function login(data) {
    return await api.post("/auth/login", data);
}

export async function register(data) {
    return await api.post("/auth/register", data);
}

export async function me() {
    return await api.get("/auth/me");
}

export async function logout() {
    return await api.post("/auth/logout");
}