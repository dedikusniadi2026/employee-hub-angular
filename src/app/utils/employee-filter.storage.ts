import {
  EMPLOYEE_FILTER_STORAGE_KEY,
  PAGE_SIZE_OPTIONS,
  DEFAULT_PAGE_SIZE,
} from '../constants/employee.constants';

export interface EmployeeListFilter {
  username: string;
  email: string;
  pageSize?: number;
}

const EMPTY_FILTER: EmployeeListFilter = {
  username: '',
  email: '',
  pageSize: DEFAULT_PAGE_SIZE,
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

// FIX: validasi pageSize. Jangan percaya apa yang ada di sessionStorage,
// karena user bisa ubah lewat DevTools.
function toSafePageSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return DEFAULT_PAGE_SIZE;
  }
  // FIX: PAGE_SIZE_OPTIONS itu readonly [5,10,25,50] karena `as const`,
  // jadi .includes() tidak terima `number` sembarang.
  // Cast ke readonly number[] dulu, atau pakai .some()
  if (!(PAGE_SIZE_OPTIONS as readonly number[]).includes(value)) {
    return DEFAULT_PAGE_SIZE;
  }
  return value;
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
    // FIX UTAMA: MERGE, bukan timpa total.
    // Kalau applyFilter tidak kirim pageSize, pakai yang lama.
    // Kalau onPageChange tidak kirim username baru, pakai yang lama.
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
    };

    sessionStorage.setItem(
      EMPLOYEE_FILTER_STORAGE_KEY,
      JSON.stringify(merged)
    );
  } catch {
    // Sengaja diam, supaya quota exceeded tidak bikin app crash
  }
}

export function clearEmployeeListFilter(): void {
  if (!isStorageAvailable()) {
    return;
  }

  try {
    sessionStorage.removeItem(EMPLOYEE_FILTER_STORAGE_KEY);
  } catch {
    // Sengaja diam
  }
}