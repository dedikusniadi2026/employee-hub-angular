import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import Swal from 'sweetalert2';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';

import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee.service';
import { OnlyNumberDirective } from '../../shared/only-number.directive';
import {
  APP_ROUTES,
  EMPLOYEE_GROUPS,
  EMPLOYEE_STATUSES,
} from '../../constants/employee.constants';
import {
  requiredBasicSalaryValidators,
  requiredBirthDateValidators,
  requiredEmailValidators,
} from '../../validators/employee.validators';
import { filterGroups } from '../../utils/group-filter.util';
import { showEmployeeAddedToast } from '../../utils/employee-toast';

function noWhitespaceValidator(
  control: AbstractControl
): ValidationErrors | null {
  const value = control.value;
  if (typeof value === 'string' && value.length > 0 && value.trim().length === 0) {
    return { whitespace: true };
  }
  return null;
}

@Component({
  selector: 'app-add-employee',
  standalone: true,
  templateUrl: './add-employee.component.html',
  styleUrls: ['./add-employee.component.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    OnlyNumberDirective,
    MatInputModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
    MatSelectModule,
    MatOptionModule,
  ],
})
export class AddEmployeeComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);

  readonly maxDate = new Date();
  readonly groups = EMPLOYEE_GROUPS;
  readonly statuses = EMPLOYEE_STATUSES;

  groupSearch = '';
  filteredGroups = [...this.groups];

  // Cegah double submit saat user klik Save 2 kali cepat.
  isSubmitting = false;

  form = this.formBuilder.group({
    username: [
      '',
      [Validators.required, noWhitespaceValidator, Validators.maxLength(50)],
    ],
    firstName: [
      '',
      [Validators.required, noWhitespaceValidator, Validators.maxLength(50)],
    ],
    lastName: [
      '',
      [Validators.required, noWhitespaceValidator, Validators.maxLength(50)],
    ],
    email: ['', requiredEmailValidators],
    birthDate: ['', requiredBirthDateValidators],
    basicSalary: [null as number | null, requiredBasicSalaryValidators],
    status: ['', Validators.required],
    group: ['', Validators.required],
    description: [
      '',
      [Validators.required, noWhitespaceValidator, Validators.maxLength(500)],
    ],
  });

  onGroupSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value ?? '';
    this.groupSearch = value;
    this.filteredGroups = filterGroups(this.groups, value);
  }

  onGroupSelected(): void {
    this.groupSearch = '';
    this.filteredGroups = [...this.groups];
  }

  onGroupClosed(): void {
    this.groupSearch = '';
    this.filteredGroups = [...this.groups];
  }

  save(): void {
    if (this.isSubmitting) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const formValue = this.form.getRawValue();

    // Normalisasi: trim + email lowercase.
    const username = (formValue.username ?? '').trim();
    const email = (formValue.email ?? '').trim().toLowerCase();

    // Pakai method service, jangan load 100 data cuma untuk cek duplikat.
    if (this.employeeService.isUsernameTaken(username)) {
      this.form.get('username')?.setErrors({ duplicate: true });
      this.form.get('username')?.markAsTouched();
      return;
    }

    this.isSubmitting = true;

    try {
      const newEmployee = this.buildEmployeePayload(formValue, username, email);
      this.employeeService.addEmployee(newEmployee);
      showEmployeeAddedToast(this.toastr, newEmployee);
      this.router.navigate([APP_ROUTES.employees]);
    } catch (error) {
      // Jangan biarkan throw diam. Tampilkan pesan ke user.
      this.toastr.error(
        error instanceof Error ? error.message : 'Gagal menyimpan employee.',
        'Error'
      );
    } finally {
      this.isSubmitting = false;
    }
  }

  async cancel(): Promise<void> {
    if (!this.form.dirty) {
      this.router.navigate([APP_ROUTES.employees]);
      return;
    }

    const result = await Swal.fire({
      title: 'Batalkan pengisian?',
      text: 'Data yang sudah kamu isi akan hilang.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, batalkan',
      cancelButtonText: 'Lanjut isi',
      reverseButtons: true,
      focusCancel: true,
    });

    if (result.isConfirmed) {
      this.router.navigate([APP_ROUTES.employees]);
    }
  }

  private buildEmployeePayload(
    formValue: ReturnType<typeof this.form.getRawValue>,
    username: string,
    email: string
  ): Omit<Employee, 'id'> {
    const birthDateRaw: unknown = formValue.birthDate;
    const birthDate =
      birthDateRaw instanceof Date
        ? birthDateRaw
        : new Date(birthDateRaw as string | number);

    if (Number.isNaN(birthDate.getTime())) {
      throw new Error('Birth date tidak valid.');
    }

    return {
      username,
      firstName: (formValue.firstName ?? '').trim(),
      lastName: (formValue.lastName ?? '').trim(),
      email,
      birthDate,
      basicSalary: Number(formValue.basicSalary),
      status: formValue.status as Employee['status'],
      group: formValue.group as Employee['group'],
      description: (formValue.description ?? '').trim(),
    };
  }
}