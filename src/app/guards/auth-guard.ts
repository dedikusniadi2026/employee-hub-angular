import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = (route, state): boolean | UrlTree => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // FIX: jangan return true di server. Return UrlTree ke /login.
  // Kalau return true di server, HTML halaman protected ke-render dan bocor ke client.
  // UrlTree jalan di server dan di browser, tanpa perlu navigate.
  if (auth.isLoggedIn()) {
    return true;
  }

  // FIX: simpan URL tujuan, supaya setelah login balik ke halaman yang dimau,
  // bukan ke halaman default.
  // Contoh: mau ke /employees/5 tanpa login -> /login?returnUrl=/employees/5
  // Setelah login sukses -> navigate ke /employees/5
  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};