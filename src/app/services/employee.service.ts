import { Injectable } from '@angular/core';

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

  constructor() {
    this.generateDummyData();
  }

  getEmployees(): Employee[] {
    return this.employees.map((e) => ({ ...e, birthDate: new Date(e.birthDate) }));
  }

  getEmployee(id: number): Employee | undefined {
    const found = this.employees.find((employee) => employee.id === id);
    if (!found) {
      return undefined;
    }
    return { ...found, birthDate: new Date(found.birthDate) };
  }

  addEmployee(newEmployee: Omit<Employee, 'id'>): Employee {
    const username = (newEmployee.username ?? '').trim();
    if (!username) {
      throw new Error('Username wajib diisi');
    }
    if (this.isUsernameTaken(username)) {
      throw new Error('Username sudah dipakai');
    }
    if (newEmployee.basicSalary == null || newEmployee.basicSalary < 0) {
      throw new Error('Basic salary tidak boleh negatif');
    }

    const employeeWithId: Employee = {
      ...newEmployee,
      username,
      email: (newEmployee.email ?? '').trim().toLowerCase(),
      firstName: (newEmployee.firstName ?? '').trim(),
      lastName: (newEmployee.lastName ?? '').trim(),
      description: (newEmployee.description ?? '').trim(),
      birthDate: new Date(newEmployee.birthDate),
      id: this.nextId++,
    };

    this.employees.unshift(employeeWithId);
    return { ...employeeWithId, birthDate: new Date(employeeWithId.birthDate) };
  }

  isUsernameTaken(username: string, excludeId?: number): boolean {
    const normalized = username.trim().toLowerCase();
    if (!normalized) {
      return false;
    }
    return this.employees.some(
      (e) =>
        e.id !== excludeId &&
        (e.username ?? '').trim().toLowerCase() === normalized
    );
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

    this.nextId =
      this.employees.length === 0
        ? 1
        : Math.max(...this.employees.map((e) => e.id)) + 1;
  }
}