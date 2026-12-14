import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const AUTH_STORAGE_KEY = 'employee-hub-auth';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly isBrowser: boolean;

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  login(username: string, password: string): boolean {
    const isValid = username === 'admin' && password === 'admin123';
    if (!isValid) {
      return false;
    }

    if (this.isBrowser) {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ username, loggedInAt: new Date().toISOString() })
      );
    }
    return true;
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }

isLoggedIn(): boolean {
  if (!this.isBrowser) {
    return false;
  }
  return localStorage.getItem(AUTH_STORAGE_KEY) !== null;
}

  getUsername(): string | null {
    if (!this.isBrowser) {
      return null;
    }
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as { username?: unknown };
      return typeof parsed.username === 'string' ? parsed.username : null;
    } catch {
      return null;
    }
  }
}