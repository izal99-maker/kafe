// ===================================================
// API Client — KafePro
// Fetch wrapper with JWT auth header
// ===================================================

// In production (served from Express), use same-origin (empty string)
// In development (Vite dev server), use VITE_API_URL or fallback to localhost:3001
const BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3001" : "");

function getToken(): string | null {
    return localStorage.getItem("kafepro_token");
}

export function setToken(token: string) {
    localStorage.setItem("kafepro_token", token);
}

export function clearToken() {
    localStorage.removeItem("kafepro_token");
    localStorage.removeItem("kafepro_user");
}

export function getSavedUser() {
    try {
        const u = localStorage.getItem("kafepro_user");
        return u ? JSON.parse(u) : null;
    } catch { return null; }
}

export function saveUser(user: any) {
    localStorage.setItem("kafepro_user", JSON.stringify(user));
}

async function request<T = any>(endpoint: string, options: RequestInit = {}, retries = 5, delayMs = 1000): Promise<T> {
    const token = getToken();
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string> || {}),
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
        const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

        if (!res.ok) {
            const body = await res.json().catch(() => ({ error: res.statusText }));

            if (res.status === 401) {
                const isLoginRequest = endpoint === "/api/auth/login";

                // 401 on login means credential/auth input problem, not expired session
                if (!isLoginRequest) {
                    clearToken();
                    if (window.location.pathname !== "/login") {
                        window.location.href = "/login";
                    }
                    throw new Error("Session expired");
                }
            }

            throw new Error(body.error || res.statusText);
        }

        return res.json();
    } catch (error: any) {
        // Automatically retry on completely failed network requests (e.g. backend booting up) up to 5 times
        if ((error instanceof TypeError || error.message.includes('fetch')) && retries > 0) {
            console.warn(`[Auto-Retry] Backend unreachable, retrying ${endpoint} in ${delayMs}ms. Attempts left: ${retries - 1}`);
            await new Promise(r => setTimeout(r, delayMs));
            return request<T>(endpoint, options, retries - 1, delayMs);
        }
        throw error;
    }
}

export const api = {
    get: <T = any>(url: string) => request<T>(url),
    post: <T = any>(url: string, data?: any) => request<T>(url, { method: "POST", body: JSON.stringify(data) }),
    put: <T = any>(url: string, data?: any) => request<T>(url, { method: "PUT", body: JSON.stringify(data) }),
    delete: <T = any>(url: string) => request<T>(url, { method: "DELETE" }),
    // Utility untuk cek status koneksi ke server
    ping: async () => {
        try {
            await fetch(`${BASE_URL}/api/health`, { method: "GET", cache: "no-store", signal: AbortSignal.timeout(3000) });
            return true;
        } catch {
            return false;
        }
    }
};

// ─── Auth helpers ───
export async function login(username: string, password: string) {
    const res = await api.post<{ token: string; user: any }>("/api/auth/login", { username, password });
    setToken(res.token);
    saveUser(res.user);
    return res;
}

export async function checkAuth() {
    try {
        const res = await api.get<{ user: any }>("/api/auth/me");
        return res.user;
    } catch {
        return null;
    }
}

export function logout() {
    clearToken();
    window.location.href = "/logout";
}

export function isAuthenticated(): boolean {
    return !!getToken();
}
// ─── User Management ───
export interface User {
    id: number;
    username: string;
    role: "owner" | "manager" | "kasir";
    name: string;
    is_active: number;
    permissions: Record<string, string[]>; // e.g. { "pos": ["buka", "baru"], "produk": ["buka"] }
    created_at: string;
}

export const usersApi = {
    getAll: () => api.get<User[]>("/api/users"),
    create: (data: Partial<User> & { password?: string }) => api.post<User>("/api/users", data),
    update: (id: number, data: Partial<User>) => api.put<User>(`/api/users/${id}`, data),
    resetPassword: (id: number, password: string) => api.put(`/api/users/${id}/password`, { password }),
    delete: (id: number) => api.delete(`/api/users/${id}`),
};

/**
 * Helper to check if a user has a specific permission for a module
 * @param user The user object (usually from getSavedUser or store)
 * @param module The module name (e.g. 'pos', 'produk', 'laporan')
 * @param action The action (e.g. 'buka', 'baru', 'ubah', 'hapus')
 */
export function hasPermission(user: User | null, module: string, action: "buka" | "baru" | "ubah" | "hapus"): boolean {
    if (!user) return false;
    // Owner always has all permissions
    if (user.role === "owner") return true;
    
    const perms = user.permissions || {};
    // Check if module exists and has the action
    return perms[module]?.includes(action) || false;
}
