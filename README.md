# EmployeeHub — Employee Management

Mini backoffice aplikasi manajemen karyawan yang dibangun dengan **Angular 21** (standalone components) dan **Angular Material**.

Aplikasi ini memiliki 4 halaman: Login, Employee List, Add Employee, dan Employee Detail. Responsive untuk desktop & mobile.

## Fitur

- **Login** — autentikasi fungsional dengan kredensial hardcode, auth guard, dan sesi tersimpan di `localStorage`.
- **Employee List** — 100 dummy data dengan paging, sorting, pencarian 2 parameter (username & email, rule AND), pilihan jumlah baris per halaman (5/10/25/50), serta aksi edit (notifikasi kuning) dan delete (notifikasi merah).
- **Add Employee** — seluruh field mandatory, datetime picker birthDate (maksimal hari ini), validasi format email, basic salary angka, dropdown group dengan search textbox (10 group), tombol Save & Cancel.
- **Employee Detail** — data terformat (basic salary `Rp. xx.xxx,xx`, tanggal lokal), tombol `OK` kembali ke list tanpa menghilangkan filter pencarian sebelumnya.
- **Clear Filters** — tombol untuk reset filter Username & Email ke kondisi awal, langsung kembali ke 100 data + kembali ke halaman 1.
- **Login UX** — password dengan tombol show/hide (icon mata), label mandatory `*` untuk Username & Password, dan 1 tombol Logout di sidebar.
- Responsive web design (desktop & mobile).

## Model Data Employee

```ts
interface Employee {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: Date;        // datetime picker, maksimal hari ini
  basicSalary: number;    // ditampilkan sebagai Rp. xx.xxx,xx
  status: string;         // Active | Inactive
  group: string;          // salah satu dari 10 group di bawah
  description: string;    // teks deskripsi, bukan tanggal
}
```

> Catatan: di dokumen soal, `description` tertulis `datetime`. Itu dianggap typo, karena description adalah teks bebas. Yang benar `datetime` adalah `birthDate`.

## Daftar Group (10)

Sesuai `EMPLOYEE_GROUPS` di `src/app/constants/employee.constants.ts`:

1. IT
2. Finance
3. HR
4. Sales
5. Marketing
6. Support
7. QA
8. Security
9. Legal
10. Operation

Status: `Active`, `Inactive`.

## Environment

| Kebutuhan   | Versi                                                                 |
| ----------- | [STRIPPED 69 bytes] |
| Node.js     | `^20.19.0` \| `^22.12.0` \| `>=24.0.0` (requirement Angular 21)       |
| npm         | >= 10                                                                 |
| Angular CLI | 21 (sudah tersedia sebagai devDependency, tidak perlu install global) |

## Cara Menjalankan

```bash
# 1. Install dependencies
npm install

# 2. Jalankan development server
npm start
```

Buka browser ke `http://localhost:4200/`.

### Kredensial Login

| Username | Password   |
| -------- | ---------- |
| `admin`  | `admin123` |

### Alur Uji Cepat

1. Login dengan `admin` / `admin123`.
2. Di Employee List, isi search Username `user5` -> tekan Enter -> yang tampil hanya `user5`.
3. Klik Detail di baris `user5` -> klik `OK` -> search `user5` masih ada.
4. Klik Add Employee -> isi semua field -> Save -> data muncul di List + toast sukses.
5. Klik Clear Filters -> kembali ke 100 data + halaman 1.

## Build Production

```bash
npm run build
```

Artifact tersimpan di folder `dist/employee-management/`. Proyek ini dikonfigurasi dengan SSR; untuk menjalankan hasil build:

```bash
npm run serve:ssr:employee-management
```

## Unit Test

```bash
npm test
```

## Struktur Kode

```
src/app/
├── constants/    # konstanta (group, status, paging, routes)
├── guards/       # auth guard (hanya cek auth di browser, return true di server)
├── layouts/      # dashboard shell, sidebar, topbar
├── models/       # interface Employee
├── pages/        # login, employee-list, add-employee, employee-detail
├── services/     # auth & employee (in-memory data store, localStorage untuk sesi)
├── shared/       # OnlyNumberDirective (blokir input `e` di Basic Salary), LucideIcon
├── utils/        # filter storage (sessionStorage), toast helper, group filter
└── validators/   # custom validator form employee
```

## Catatan SSR

Proyek ini memakai SSR. Karena itu:

- `localStorage` / `window` / `document` hanya diakses di browser, dicek dengan `isPlatformBrowser()`.
- Auth guard return `true` di server, cek auth dilakukan lagi di browser. Ini mencegah user yang sudah login terlempar ke Login saat buka URL langsung.
- `ngx-toastr` hanya dipanggil di browser. Di server, halaman Detail yang tidak ditemukan hanya menampilkan card "Employee not found" tanpa toast.

## Troubleshooting

| Masalah | Penyebab / Solusi |
| ------- | ----------------- |
| `localStorage is not defined` | Jangan akses `localStorage` di server. Bungkus dengan `isPlatformBrowser()`. |
| `window is not defined` dari `ngx-toastr` | Jangan panggil `toastr` saat `ngOnInit` / load di server. Panggil hanya di browser / dari klik user. |
| Direct ke `/employees/5` malah ke Login lalu balik lagi | Guard jangan cek auth di server. Return `true` di server, cek di browser. |
| `TS2358: instanceof` di Add Employee | Cast `birthDate` ke `unknown` dulu sebelum `instanceof Date`. Jangan pakai `as any`. |
