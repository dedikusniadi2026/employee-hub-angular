import { Component, inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { ToastrService } from 'ngx-toastr';
import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee.service';
import { APP_ROUTES } from '../../constants/employee.constants';

const salaryFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR',
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

@Component({
  selector: 'app-employee-detail',
  standalone: true,
  imports: [CommonModule, MatButtonModule],
  templateUrl: './employee-detail.component.html',
  styleUrls: ['./employee-detail.component.scss'],
})
export class EmployeeDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employeeService = inject(EmployeeService);
  private readonly toastr = inject(ToastrService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroy$ = new Subject<void>();

  employee: Employee | undefined;
  isNotFound = false;

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      this.loadEmployee(params.get('id'));
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  backToEmployeeList(): void {
    this.router.navigate([APP_ROUTES.employees]);
  }

  getInitials(e: Employee): string {
    const f = (e.firstName || '').trim().charAt(0);
    const l = (e.lastName || '').trim().charAt(0);
    return `${f}${l}`.toUpperCase() || '?';
  }

  formatBasicSalary(value: number | undefined | null): string {
    const amount = typeof value === 'number' && Number.isFinite(value) ? value : 0;
    return salaryFormatter.format(amount).replace('Rp', 'Rp.');
  }

  private loadEmployee(idParam: string | null): void {
    this.isNotFound = false;
    this.employee = undefined;
    if (idParam == null || idParam.trim() === '') {
      this.handleNotFound('ID karyawan tidak valid');
      return;
    }
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      this.handleNotFound('ID karyawan tidak valid');
      return;
    }
    const found = this.employeeService.getEmployee(id);
    if (!found) {
      this.handleNotFound('Karyawan tidak ditemukan');
      return;
    }
    this.employee = found;
  }

  private handleNotFound(message: string): void {
    this.isNotFound = true;
    this.employee = undefined;

    // JANGAN panggil toastr di server. ngx-toastr pakai window, server tidak punya window.
    // Card "Employee not found" di HTML sudah cukup untuk server.
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.toastr.error(message, 'Error');
  }
}