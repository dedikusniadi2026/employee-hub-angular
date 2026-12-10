import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../services/auth';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { LucideIconComponent } from '../../shared/lucide-icon.component';

function noWhitespaceValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value === 'string' && value.length > 0 && value.trim().length === 0) {
    return { whitespace: true };
  }
  return null;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    LucideIconComponent,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  submitted = false;
  errorMessage = '';
  hidePassword = true;
  isSubmitting = false;

  loginForm = this.fb.group({
    username: [
      '',
      [Validators.required, noWhitespaceValidator, Validators.maxLength(50)],
    ],
    password: [
      '',
      [Validators.required, noWhitespaceValidator, Validators.maxLength(100)],
    ],
  });

  ngOnInit(): void {
    // FIX: kalau sudah login, jangan tampilkan form login lagi
    if (this.auth.isLoggedIn()) {
      this.router.navigateByUrl(this.getSafeReturnUrl());
    }
  }

  login(): void {
    if (this.isSubmitting) {
      return;
    }

    this.submitted = true;
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    // FIX: username di-trim, password JANGAN di-trim
    const username = (this.loginForm.get('username')?.value ?? '').trim();
    const password = this.loginForm.get('password')?.value ?? '';

    this.isSubmitting = true;

    let success = false;
    try {
      success = this.auth.login(username, password);
    } catch {
      success = false;
    } finally {
      this.isSubmitting = false;
    }

    if (success) {
      // FIX: baca returnUrl dari guard, jangan selalu ke /employees
      this.router.navigateByUrl(this.getSafeReturnUrl());
    } else {
      this.errorMessage = 'Username atau Password salah';
      // Kosongkan password saja, username biar tetap terisi supaya user tidak ketik ulang
      this.loginForm.get('password')?.setValue('');
    }
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  private getSafeReturnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/employees';

    // FIX: cegah Open Redirect.
    // Kalau returnUrl = "https://phishing.com", jangan ikuti.
    // Hanya boleh URL internal yang diawali / tapi bukan // (protocol-relative)
    if (!returnUrl.startsWith('/') || returnUrl.startsWith('//')) {
      return '/employees';
    }

    return returnUrl;
  }
}