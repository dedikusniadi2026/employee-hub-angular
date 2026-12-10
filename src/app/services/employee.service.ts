import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { Employee } from '../models/employee';
import {
  DUMMY_EMPLOYEE_COUNT,
  EMPLOYEE_GROUPS,
  EMPLOYEE_STATUSES,
} from '../constants/employee.constants';

@Injectable({
  providedIn: 'root',
})
export class EmployeeService {
  private employees: Employee[] = [];
  private nextId = 1;
  private readonly employeeSubject = new BehaviorSubject<Employee[]>([]);

  employees$ = this.employeeSubject.asObservable();

  constructor() {
    this.generateDummyData();
  }

  // SELALU return clone, jangan pernah return referensi asli
  getEmployees(): Employee[] {
    return this.employees.map((e) => ({ ...e, birthDate: new Date(e.birthDate) }));
  }

  getEmployee(id: number): Employee | undefined {
    const found = this.employees.find((employee) => employee.id === id);
    if (!found) return undefined;
    return { ...found, birthDate: new Date(found.birthDate) };
  }

  // FIX: terima Omit, service yang bikin id. Form tidak boleh bikin id.
  addEmployee(newEmployee: Omit<Employee, 'id'>): Employee {
    // Validasi terakhir di service, jangan percaya UI 100%
    const username = (newEmployee.username ?? '').trim();
    if (!username) {
      throw new Error('Username wajib diisi');
    }
    if (this.isUsernameTaken(username)) {
      throw new Error('Username sudah dipakai');
    }
    if (newEmployee.basicSalary < 0) {
      throw new Error('Basic salary tidak boleh negatif');
    }

    const employeeWithId: Employee = {
      ...newEmployee,
      // Clone + normalisasi di sini, jangan simpan referensi dari luar
      username,
      email: (newEmployee.email ?? '').trim().toLowerCase(),
      firstName: (newEmployee.firstName ?? '').trim(),
      lastName: (newEmployee.lastName ?? '').trim(),
      description: (newEmployee.description ?? '').trim(),
      birthDate: new Date(newEmployee.birthDate),
      id: this.nextId++,
    };

    this.employees.unshift(employeeWithId);
    this.publishChanges();

    // Return clone juga, supaya caller tidak bisa mutasi data internal
    return { ...employeeWithId, birthDate: new Date(employeeWithId.birthDate) };
  }

  deleteEmployee(id: number): void {
    const before = this.employees.length;
    this.employees = this.employees.filter((employee) => employee.id !== id);
    // Hanya publish kalau benar-benar ada yang terhapus
    if (this.employees.length !== before) {
      this.publishChanges();
    }
  }

  // FIX: tambah excludeId untuk kebutuhan Edit
  isUsernameTaken(username: string, excludeId?: number): boolean {
    const normalized = username.trim().toLowerCase();
    if (!normalized) return false;
    return this.employees.some(
      (e) =>
        e.id !== excludeId &&
        (e.username ?? '').trim().toLowerCase() === normalized
    );
  }

  updateEmployee(employee: Employee): void {
    const index = this.employees.findIndex((item) => item.id === employee.id);
    if (index < 0) {
      return;
    }

    // Cek duplikat, tapi abaikan dirinya sendiri
    if (this.isUsernameTaken(employee.username, employee.id)) {
      throw new Error('Username sudah dipakai');
    }

    // Simpan CLONE, bukan referensi dari dialog
    this.employees[index] = {
      ...employee,
      username: (employee.username ?? '').trim(),
      email: (employee.email ?? '').trim().toLowerCase(),
      firstName: (employee.firstName ?? '').trim(),
      lastName: (employee.lastName ?? '').trim(),
      description: (employee.description ?? '').trim(),
      birthDate: new Date(employee.birthDate),
    };
    this.publishChanges();
  }

  private generateDummyData(): void {
    for (let index = 1; index <= DUMMY_EMPLOYEE_COUNT; index++) {
      this.employees.push({
        id: index,
        username: `user${index}`,
        firstName: `First${index}`,
        lastName: `Last${index}`,
        email: `user${index}@gmail.com`,
        birthDate: new Date(1990 + (index % 15), index % 12, (index % 28) + 1),
        basicSalary: 5_000_000 + index * 250_000,
        status: EMPLOYEE_STATUSES[index % EMPLOYEE_STATUSES.length],
        group: EMPLOYEE_GROUPS[index % EMPLOYEE_GROUPS.length],
        description: `Employee number ${index}`,
      });
    }

    // FIX: jangan pakai length + 1, pakai max + 1
    this.nextId =
      this.employees.length === 0
        ? 1
        : Math.max(...this.employees.map((e) => e.id)) + 1;
    this.publishChanges();
  }

  private publishChanges(): void {
    // Publish clone juga
    this.employeeSubject.next(this.getEmployees());
  }
}