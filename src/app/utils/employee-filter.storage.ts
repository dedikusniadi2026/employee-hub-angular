import {
  EMPLOYEE_FILTER_STORAGE_KEY,
  PAGE_SIZE_OPTIONS,
  DEFAULT_PAGE_SIZE,
} from '../constants/employee.constants';

export interface EmployeeListFilter {
  username: string;
  email: string;
  pageSize: number;
  pageIndex: number;
}

const EMPTY_FILTER: EmployeeListFilter = {
  username: '',
  email: '',
  pageSize: DEFAULT_PAGE_SIZE,
  pageIndex: 0,
};

function isStorageAvailable(): boolean {
  if (typeof sessionStorage === 'undefined') {
    return false;
  }
  try {
    const testKey = '__storage_test__';
    sessionStorage.setItem(testKey, '1');
    sessionStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function toSafeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toSafePageSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return DEFAULT_PAGE_SIZE;
  }

  if (!(PAGE_SIZE_OPTIONS as readonly number[]).includes(value)) {
    return DEFAULT_PAGE_SIZE;
  }
  return value;
}

function toSafePageIndex(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return 0;
  }
  return Math.max(0, value);
}

export function loadEmployeeListFilter(): EmployeeListFilter {
  if (!isStorageAvailable()) {
    return { ...EMPTY_FILTER };
  }

  const storedValue = sessionStorage.getItem(EMPLOYEE_FILTER_STORAGE_KEY);
  if (!storedValue) {
    return { ...EMPTY_FILTER };
  }

  try {
    const parsed: unknown = JSON.parse(storedValue);

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...EMPTY_FILTER };
    }

    const record = parsed as Partial<Record<string, unknown>>;

    return {
      username: toSafeString(record['username']),
      email: toSafeString(record['email']),
      pageSize: toSafePageSize(record['pageSize']),
      pageIndex: toSafePageIndex(record['pageIndex']),
    };
  } catch {
    return { ...EMPTY_FILTER };
  }
}

export function saveEmployeeListFilter(
  filter: Partial<EmployeeListFilter>
): void {
  if (!isStorageAvailable()) {
    return;
  }

  try {
    const prev = loadEmployeeListFilter();

    const merged: EmployeeListFilter = {
      username:
        filter.username !== undefined
          ? toSafeString(filter.username)
          : prev.username,
      email:
        filter.email !== undefined ? toSafeString(filter.email) : prev.email,
      pageSize:
        filter.pageSize !== undefined
          ? toSafePageSize(filter.pageSize)
          : prev.pageSize,
      pageIndex:
        filter.pageIndex !== undefined
          ? toSafePageIndex(filter.pageIndex)
          : prev.pageIndex,
    };

    sessionStorage.setItem(
      EMPLOYEE_FILTER_STORAGE_KEY,
      JSON.stringify(merged)
    );
  } catch {
  }
}

export function clearEmployeeListFilter(): void {
  if (!isStorageAvailable()) {
    return;
  }

  try {
    sessionStorage.removeItem(EMPLOYEE_FILTER_STORAGE_KEY);
  } catch {
  }
}