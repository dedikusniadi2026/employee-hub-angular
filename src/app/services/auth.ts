import { isPlatformBrowser } from '@angular/common';
import { Inject, Injectable, PLATFORM_ID } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly USERNAME = 'admin';
  private readonly PASSWORD = 'admin123';

  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'auth_user';
  private readonly EXPIRES_KEY = 'auth_expires_at';

  private readonly TOKEN_TTL_MS = 60 * 60 * 1000;

  constructor(@Inject(PLATFORM_ID) private platformId: object) {}

  private get storage(): Storage | null {
    return isPlatformBrowser(this.platformId) ? localStorage : null;
  }

  private now(): number {
    return Date.now();
  }

  private generateToken(): string {
    // FIX: crypto.randomUUID() cuma ada di secure context (https / localhost).
    // Kalau dijalankan di http://192.168.x.x, dia undefined dan login akan crash.
    // Kasih fallback.
    if (
      typeof crypto !== 'undefined' &&
      typeof (crypto as any).randomUUID === 'function'
    ) {
      return (crypto as any).randomUUID();
    }
    // Fallback: cukup untuk dummy token assessment, bukan untuk production
    return `token-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2)}-${Math.random().toString(36).slice(2)}`;
  }

  private isTokenValid(): boolean {
    const storage = this.storage;
    if (!storage) return false;

    try {
      const token = storage.getItem(this.TOKEN_KEY);
      const expiresAt = storage.getItem(this.EXPIRES_KEY);

      if (!token || !expiresAt) return false;

      const exp = Number(expiresAt);
      if (!Number.isFinite(exp)) return false;

      return exp > this.now();
    } catch {
      // localStorage bisa throw di mode private / quota penuh
      return false;
    }
  }

  login(username: string, password: string): boolean {
    // FIX: trim username di service juga, jangan percaya caller 100%.
    // Password JANGAN di-trim, karena password boleh ada spasi.
    const normalizedUsername = (username ?? '').trim();

    if (normalizedUsername !== this.USERNAME || password !== this.PASSWORD) {
      return false;
    }

    const storage = this.storage;
    if (!storage) return false;

    try {
      const token = this.generateToken();
      const expiresAt = this.now() + this.TOKEN_TTL_MS;

      storage.setItem(this.TOKEN_KEY, token);
      storage.setItem(this.USER_KEY, normalizedUsername);
      storage.setItem(this.EXPIRES_KEY, String(expiresAt));

      return true;
    } catch {
      // localStorage penuh / tidak tersedia -> anggap login gagal, jangan crash
      return false;
    }
  }

  logout(): void {
    const storage = this.storage;
    if (!storage) return;
    try {
      storage.removeItem(this.TOKEN_KEY);
      storage.removeItem(this.USER_KEY);
      storage.removeItem(this.EXPIRES_KEY);
    } catch {
      // Diam saja, logout tidak boleh crash
    }
  }

  isLoggedIn(): boolean {
    const ok = this.isTokenValid();
    if (!ok) {
      this.logout();
    }
    return ok;
  }

  getUsername(): string | null {
    // FIX: cek token valid dulu. Jangan balikin username kalau sudah expired.
    if (!this.isTokenValid()) {
      return null;
    }
    const storage = this.storage;
    if (!storage) return null;
    try {
      return storage.getItem(this.USER_KEY);
    } catch {
      return null;
    }
  }
}