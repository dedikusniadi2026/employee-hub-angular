import {
  AbstractControl,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';

export const BASIC_SALARY_PATTERN = /^[0-9]+(\.[0-9]+)?$/;

const MAX_SALARY = 1_000_000_000;
const MIN_SALARY = 1;

export const emailValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const raw = control.value;
  if (raw == null || raw === '') {
    return null;
  }
  if (typeof raw !== 'string') {
    return { email: true };
  }

  const value = raw.trim();
  if (value.length === 0) {
    return { email: true };
  }

  const emailControl = { value } as AbstractControl;
  const emailError = Validators.email(emailControl);
  if (emailError) {
    return emailError;
  }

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
    return null;
  }

  const selectedDate = new Date(value);

  if (isNaN(selectedDate.getTime())) {
    return { invalidDate: true };
  }

  const today = new Date();
  selectedDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  if (selectedDate.getTime() > today.getTime()) {
    return { maxDate: { max: today } };
  }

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
    return null;
  }

  const strValue = String(value).trim();

  if (!BASIC_SALARY_PATTERN.test(strValue)) {
    return { pattern: { requiredPattern: BASIC_SALARY_PATTERN.source } };
  }

  const num = Number(strValue);
  if (!Number.isFinite(num)) {
    return { pattern: { requiredPattern: BASIC_SALARY_PATTERN.source } };
  }

  if (num < MIN_SALARY) {
    return { min: { min: MIN_SALARY, actual: num } };
  }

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