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
export class AddEmployeeComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toastr = inject(ToastrService);

  readonly maxDate = new Date();
  readonly groups = EMPLOYEE_GROUPS;
  readonly statuses = EMPLOYEE_STATUSES;

  groupSearch = '';
  filteredGroups = [...this.groups];

  isSubmitting = false;

  // null = mode Add, angka = mode Edit
  editId: number | null = null;

  get isEditMode(): boolean {
    return this.editId !== null;
  }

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

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) {
      return; // mode Add, form kosong seperti sebelumnya
    }

    const id = Number(idParam);
    const employee = Number.isNaN(id)
      ? undefined
      : this.employeeService.getEmployee(id);

    if (!employee) {
      this.toastr.error('Employee tidak ditemukan', 'Edit', {
        toastClass: 'ngx-toastr toast-delete',
      });
      this.router.navigate([APP_ROUTES.employees]);
      return;
    }

    this.editId = employee.id;

    this.form.patchValue({
      username: employee.username,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      // control birthDate tipenya string, tapi datepicker butuh Date
      birthDate: employee.birthDate as unknown as string,
      basicSalary: employee.basicSalary,
      status: employee.status,
      group: employee.group,
      description: employee.description,
    });

    // patchValue bikin form dirty, padahal user belum mengubah apa-apa.
    // Reset supaya Cancel tidak nanya konfirmasi kalau belum diubah.
    this.form.markAsPristine();
  }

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

    const username = (formValue.username ?? '').trim();
    const email = (formValue.email ?? '').trim().toLowerCase();

    // Di mode edit, username sendiri tidak boleh dianggap duplikat
    if (
      this.employeeService.isUsernameTaken(
        username,
        this.editId ?? undefined
      )
    ) {
      this.form.get('username')?.setErrors({ duplicate: true });
      this.form.get('username')?.markAsTouched();
      return;
    }

    this.isSubmitting = true;

    try {
      const payload = this.buildEmployeePayload(formValue, username, email);

      if (this.isEditMode && this.editId !== null) {
        this.employeeService.updateEmployee(this.editId, payload);
        this.toastr.success(
          `${payload.firstName} ${payload.lastName} berhasil diperbarui`,
          'Edit',
          { toastClass: 'ngx-toastr toast-edit' }
        );
      } else {
        this.employeeService.addEmployee(payload);
        showEmployeeAddedToast(this.toastr, payload);
      }

      this.router.navigate([APP_ROUTES.employees]);
    } catch (error) {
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