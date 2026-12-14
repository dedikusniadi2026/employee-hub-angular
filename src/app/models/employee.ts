import {
  EMPLOYEE_GROUPS,
  EMPLOYEE_STATUSES,
} from '../constants/employee.constants';

export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];
export type EmployeeGroup = (typeof EMPLOYEE_GROUPS)[number];

export interface Employee {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: Date;
  basicSalary: number;
  status: EmployeeStatus;
  group: EmployeeGroup;
  description: string;
}