import {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';

// Tetap export supaya file lain yang import tidak error
export const BASIC_SALARY_PATTERN = /^[0-9]+(\.[0-9]+)?$/;

const MAX_SALARY = 1_000_000_000; // 1 Miliar, cegah 999... jebol layout
const MIN_SALARY = 1;

// Email: trim dulu, baru cek. Jangan percaya Validators.email mentah-mentah
// karena dia tidak trim spasi copy-paste dari WhatsApp.
export const emailValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const raw = control.value;
  if (raw == null || raw === '') {
    return null; // Biar Validators.required yang handle kosong
  }
  if (typeof raw !== 'string') {
    return { email: true };
  }

  const value = raw.trim();
  if (value.length === 0) {
    return { email: true };
  }

  // Pakai Validators.email untuk cek format, tapi ke value yang sudah di-trim
  const emailControl = { value } as AbstractControl;
  const emailError = Validators.email(emailControl);
  if (emailError) {
    return emailError;
  }

  // Tolak spasi di tengah: "budi @gmail.com"
  if (/\s/.test(value)) {
    return { email: true };
  }

  return null;
};

export const birthDateMaxTodayValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = control.value;
  if (!value) {
    return null; // Biar Validators.required yang handle kosong
  }

  const selectedDate = new Date(value);

  // FIX UTAMA: tolak Invalid Date duluan
  // Kalau tidak, "abc" dianggap valid karena NaN > today = false
  if (isNaN(selectedDate.getTime())) {
    return { invalidDate: true };
  }

  const today = new Date();
  selectedDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  if (selectedDate.getTime() > today.getTime()) {
    return { maxDate: { max: today } };
  }

  // Opsional tapi bagus: tolak tanggal terlalu tua, misal sebelum 1900
  // Kalau soal tidak minta, boleh hapus blok ini
  const minDate = new Date(1900, 0, 1);
  if (selectedDate.getTime() < minDate.getTime()) {
    return { minDate: { min: minDate } };
  }

  return null;
};

export const basicSalaryValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = control.value;
  if (value == null || value === '') {
    return null; // Biar Validators.required yang handle kosong
  }

  // Bisa datang sebagai number (dari input type=number) atau string (dari paste)
  const strValue = String(value).trim();

  // Tolak e, -, +, Rp, spasi, koma, dll. Hanya angka + 1 titik desimal
  if (!BASIC_SALARY_PATTERN.test(strValue)) {
    return { pattern: { requiredPattern: BASIC_SALARY_PATTERN.source } };
  }

  const num = Number(strValue);
  if (!Number.isFinite(num)) {
    return { pattern: { requiredPattern: BASIC_SALARY_PATTERN.source } };
  }

  // FIX: tolak 0 dan 0.00
  if (num < MIN_SALARY) {
    return { min: { min: MIN_SALARY, actual: num } };
  }

  // FIX: tolak 999... yang bikin format Rupiah jebol
  if (num > MAX_SALARY) {
    return { max: { max: MAX_SALARY, actual: num } };
  }

  return null;
};

export const requiredEmailValidators = [Validators.required, emailValidator];

export const requiredBasicSalaryValidators = [
  Validators.required,
  basicSalaryValidator,
];

export const requiredBirthDateValidators = [
  Validators.required,
  birthDateMaxTodayValidator,
];