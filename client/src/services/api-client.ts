import { webCryptoService, type EncryptedDataPacket } from './web-crypto.service';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'textvault_jwt';
const USER_KEY = 'textvault_user';

export interface UserProfile {
    id: string;
    email: string;
    createdAt: string;
}

export interface StoredPackageItem {
    id: string;
    file_name: string;
    size_bytes: number;
    packet_json: EncryptedDataPacket;
    share_token: string | null;
    expires_at: string | null;
    created_at: string;
}

export interface AuditLogItem {
    id: string;
    action: string;
    metadata: Record<string, unknown>;
    created_at: string;
}

class ApiClient {
    private isTokenExpired(token: string): boolean {
        try {
            const payloadPart = token.split('.')[1];
            if (!payloadPart) return true;
            const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
            const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
            const payload = JSON.parse(window.atob(padded)) as { exp?: number };
            if (typeof payload.exp !== 'number') return false;
            return payload.exp * 1000 <= Date.now();
        } catch {
            return true;
        }
    }

    public getToken(): string | null {
        const token = localStorage.getItem(TOKEN_KEY);
        if (!token) return null;
        if (this.isTokenExpired(token)) {
            this.clearSession();
            return null;
        }
        return token;
    }

    public getCurrentUser(): UserProfile | null {
        const raw = localStorage.getItem(USER_KEY);
        if (!raw) return null;
        try {
            return JSON.parse(raw) as UserProfile;
        } catch {
            this.clearSession();
            return null;
        }
    }

    public isAuthenticated(): boolean {
        return Boolean(this.getToken());
    }

    public clearSession(): void {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    }

    private async request<T>(
        path: string,
        options: RequestInit = {},
        skipAuthRedirect = false
    ): Promise<T> {
        const token = this.getToken();
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...(options.headers as Record<string, string>),
        };
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers,
        });

        const data = await response.json().catch(() => null);

        if (response.status === 401 && token && !skipAuthRedirect) {
            this.clearSession();
            if (window.location.pathname !== '/login') {
                window.location.assign('/login');
            }
            throw new Error(data?.message || 'Your session has expired. Please log in again.');
        }

        if (!response.ok) {
            throw new Error(data?.message || `Request error (${response.status})`);
        }

        if (data === null) {
            throw new Error('The server returned an invalid response');
        }

        return data as T;
    }

    public async register(email: string, password: string) {
        const preHashedPassword = await webCryptoService.hashAuthPassword(email, password);
        return this.request<{ message: string; user: UserProfile }>('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, password: preHashedPassword }),
        });
    }

    public async login(email: string, password: string) {
        const preHashedPassword = await webCryptoService.hashAuthPassword(email, password);
        const res = await this.request<{ token: string; user: UserProfile }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password: preHashedPassword }),
        });
        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
        return res;
    }

    public async logout(): Promise<void> {
        try {
            if (this.getToken()) {
                await this.request('/auth/logout', { method: 'POST' }, true);
            }
        } catch {
        } finally {
            this.clearSession();
        }
    }

    public async deleteAccount(password: string): Promise<void> {
        const user = this.getCurrentUser();
        if (!user?.email) {
            throw new Error('The current user could not be identified');
        }
        const preHashedPassword = await webCryptoService.hashAuthPassword(user.email, password);
        await this.request('/auth/account', {
            method: 'DELETE',
            body: JSON.stringify({ password: preHashedPassword }),
        });
        this.clearSession();
    }

    public async listPackages() {
        return this.request<{
            packages: StoredPackageItem[];
            totalCount: number;
            totalBytes: number;
            quotaBytes: number;
        }>('/storage/packages');
    }

    public async savePackage(params: {
        fileName: string;
        packet: EncryptedDataPacket;
        ttlHours?: number | null;
    }) {
        return this.request<{ package: StoredPackageItem }>('/storage/packages', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }

    public async deletePackage(id: string) {
        return this.request<{ message: string }>(`/storage/packages/${id}`, {
            method: 'DELETE',
        });
    }

    public async sharePackage(id: string, ttlHours: number) {
        return this.request<{ package: StoredPackageItem }>(`/storage/packages/${id}/share`, {
            method: 'POST',
            body: JSON.stringify({ ttlHours }),
        });
    }

    public async getSharedPackage(token: string) {
        return this.request<{
            id: string;
            fileName: string;
            packet: EncryptedDataPacket;
            createdAt: string;
        }>(`/storage/shared/${token}`);
    }

    public async getAuditLogs() {
        return this.request<{ logs: AuditLogItem[] }>('/audit/logs');
    }
}

export const apiClient = new ApiClient();