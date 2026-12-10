import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';

import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatOptionModule } from '@angular/material/core';
import Swal from 'sweetalert2';

import { Employee } from '../../models/employee';
import {
  EMPLOYEE_GROUPS,
  EMPLOYEE_STATUSES,
} from '../../constants/employee.constants';
import {
  requiredBasicSalaryValidators,
  requiredBirthDateValidators,
  requiredEmailValidators,
} from '../../validators/employee.validators';
import { filterGroups } from '../../utils/group-filter.util';
import { OnlyNumberDirective } from '../../shared/only-number.directive';

// Samakan dengan Add: spasi doang ditolak
function noWhitespaceValidator(
  control: AbstractControl
): ValidationErrors | null {
  const value = control.value;
  if (typeof value === 'string' && value.trim().length === 0 && value.length > 0) {
    return { whitespace: true };
  }
  return null;
}

@Component({
  selector: 'app-edit-employee',
  standalone: true,
  templateUrl: './edit-employee.component.html',
  styleUrls: ['./edit-employee.component.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    OnlyNumberDirective,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCardModule,
    MatSelectModule,
    MatOptionModule,
  ],
})
export class EditEmployeeComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<EditEmployeeComponent>);
  private readonly dialogData = inject(MAT_DIALOG_DATA) as { employee: Employee };

  readonly maxDate = new Date();
  readonly groups = EMPLOYEE_GROUPS;
  readonly statuses = EMPLOYEE_STATUSES;

  groupSearch = '';
  filteredGroups = [...this.groups];
  isSubmitting = false;

  // Simpan id asli di luar form. JANGAN masukkan id ke form.
  // Kalau id ada di form, user bisa ganti id dan menimpa data orang lain.
  private readonly originalId = this.dialogData.employee.id;
  private readonly originalEmployee = this.dialogData.employee;

  form = this.formBuilder.group({
    // FIX: id DIHAPUS dari form
    username: [
      this.dialogData.employee.username,
      [Validators.required, noWhitespaceValidator, Validators.maxLength(50)],
    ],
    firstName: [
      this.dialogData.employee.firstName,
      [Validators.required, noWhitespaceValidator, Validators.maxLength(50)],
    ],
    lastName: [
      this.dialogData.employee.lastName,
      [Validators.required, noWhitespaceValidator, Validators.maxLength(50)],
    ],
    email: [this.dialogData.employee.email, requiredEmailValidators],
    birthDate: [this.dialogData.employee.birthDate, requiredBirthDateValidators],
    basicSalary: [this.dialogData.employee.basicSalary, requiredBasicSalaryValidators],
    status: [this.dialogData.employee.status, Validators.required],
    group: [this.dialogData.employee.group, Validators.required],
    description: [
      this.dialogData.employee.description,
      [Validators.required, noWhitespaceValidator, Validators.maxLength(500)],
    ],
  });

  onGroupSearch(searchText: string): void {
    this.groupSearch = searchText;
    this.filteredGroups = filterGroups(this.groups, searchText);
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

    // Validasi Invalid Date di sini, jangan kirim Invalid Date ke service
    const birthDateRaw = formValue.birthDate;
    const birthDate = birthDateRaw ? new Date(birthDateRaw as any) : new Date(NaN);
    if (isNaN(birthDate.getTime())) {
      this.form.get('birthDate')?.setErrors({ invalidDate: true });
      this.form.get('birthDate')?.markAsTouched();
      return;
    }

    // Cek duplikat di sini TIDAK cukup, karena service juga cek.
    // Tapi kita tampilkan error di form supaya user tahu, bukan diam-diam throw.
    // Pengecekan final tetap di service + di List (try/catch).
    // Di sini kita TIDAK panggil service, karena Edit tidak inject service.
    // Jadi kita kirim data yang sudah bersih, List + Service yang validasi final.

    this.isSubmitting = true;

    const updatedEmployee: Employee = {
      id: this.originalId, // Pakai id asli, bukan dari form
      username,
      firstName: (formValue.firstName ?? '').trim(),
      lastName: (formValue.lastName ?? '').trim(),
      email,
      birthDate,
      basicSalary: Number(formValue.basicSalary),
      status: formValue.status!,
      group: formValue.group!,
      description: (formValue.description ?? '').trim(),
    };

    this.dialogRef.close(updatedEmployee);
  }

  async close(): Promise<void> {
    // FIX: sama seperti Add, kalau form kotor tanya dulu
    if (!this.form.dirty) {
      this.dialogRef.close();
      return;
    }

    const result = await Swal.fire({
      title: 'Batalkan perubahan?',
      text: 'Perubahan yang belum disimpan akan hilang.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, batalkan',
      cancelButtonText: 'Lanjut edit',
      reverseButtons: true,
      focusCancel: true,
    });

    if (result.isConfirmed) {
      this.dialogRef.close();
    }
  }
}