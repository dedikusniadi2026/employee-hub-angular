import {
  AfterViewInit,
  Component,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, debounceTime, takeUntil } from 'rxjs';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import Swal from 'sweetalert2';

import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee.service';
import {
  APP_ROUTES,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
} from '../../constants/employee.constants';
import {
  loadEmployeeListFilter,
  saveEmployeeListFilter,
} from '../../utils/employee-filter.storage';
import { LucideIconComponent } from '../../shared/lucide-icon.component';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTooltipModule,
    LucideIconComponent,
  ],
  templateUrl: './employee-list.component.html',
  styleUrl: './employee-list.component.scss',
})
export class EmployeeListComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);

  private readonly filterChange$ = new Subject<void>();
  private readonly destroy$ = new Subject<void>();

  readonly displayedColumns = [
    'id',
    'username',
    'name',
    'email',
    'birthDate',
    'basicSalary',
    'status',
    'group',
    'description',
    'action',
  ] as const;

  readonly pageSizeOptions = PAGE_SIZE_OPTIONS;

  dataSource = new MatTableDataSource<Employee>();

  usernameFilter = '';
  emailFilter = '';
  pageSize = DEFAULT_PAGE_SIZE;
  pageIndex = 0;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.restoreFilters();
    this.setupSorting();
    this.loadEmployees();

    // distinctUntilChanged dihapus: Subject<void> selalu mengirim undefined,
    // jadi semua ketikan setelah yang pertama dibuang.
    this.filterChange$
      .pipe(debounceTime(300), takeUntil(this.destroy$))
      .subscribe(() => this.applyFilter());
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    if (this.paginator) {
      this.paginator.pageSize = this.pageSize;
      this.paginator.pageIndex = this.clampPageIndex(this.pageIndex);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.filterChange$.complete();
  }

  navigateToAddEmployee(): void {
    this.router.navigate([APP_ROUTES.addEmployee]);
  }

  viewDetail(employee: Employee): void {
    if (employee?.id == null) {
      return;
    }
    this.persistFilterState();
    this.router.navigate([APP_ROUTES.employeeDetail(employee.id)]);
  }

  editEmployee(employee: Employee): void {
    if (!employee?.id) {
      return;
    }
    this.persistFilterState();
    this.router.navigate(['/employees', employee.id, 'edit']);
  }

  async deleteEmployee(employee: Employee): Promise<void> {
    if (!employee) {
      return;
    }

    const result = await Swal.fire({
      title: 'Delete employee?',
      text: `${employee.firstName} ${employee.lastName} (${employee.username}) akan dihapus.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete',
      cancelButtonText: 'No',
      reverseButtons: true,
      focusCancel: true,
      customClass: {
        popup: 'delete-confirm-popup',
        icon: 'delete-confirm-icon',
        title: 'delete-confirm-title',
        htmlContainer: 'delete-confirm-message',
        actions: 'delete-confirm-actions',
        confirmButton: 'delete-confirm-button',
        cancelButton: 'delete-cancel-button',
      },
      buttonsStyling: false,
    });

    if (!result.isConfirmed) {
      return;
    }

    const deleted = this.employeeService.deleteEmployee(employee.id);

    if (!deleted) {
      this.toastr.error('Employee tidak ditemukan', 'Delete', {
        toastClass: 'ngx-toastr toast-delete',
      });
      return;
    }

    this.loadEmployees();

    if (this.paginator && this.dataSource.data.length > 0) {
      const lastPage = Math.max(0, this.paginator.getNumberOfPages() - 1);
      if (this.paginator.pageIndex > lastPage) {
        this.paginator.pageIndex = lastPage;
        this.pageIndex = lastPage;
        this.persistFilterState();
      }
    }

    this.toastr.success(
      `${employee.firstName} ${employee.lastName} berhasil dihapus`,
      'Delete',
      { toastClass: 'ngx-toastr toast-delete' }
    );
  }

  onUsernameChange(value: string): void {
    this.usernameFilter = value ?? '';
    this.filterChange$.next();
  }

  onEmailChange(value: string): void {
    this.emailFilter = value ?? '';
    this.filterChange$.next();
  }

  getInitials(employee: Employee): string {
    const first = (employee?.firstName ?? '').trim().charAt(0) || '?';
    const last = (employee?.lastName ?? '').trim().charAt(0) || '';
    return `${first}${last}`.toUpperCase();
  }

  applyFilter(): void {
    this.pageIndex = 0;
    this.persistFilterState();
    this.reloadAndResetToFirstPage();
  }

  clearFilters(): void {
    this.usernameFilter = '';
    this.emailFilter = '';
    this.applyFilter();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.pageIndex = event.pageIndex;
    this.persistFilterState();
  }

  changePageSize(): void {
    if (!this.paginator) {
      return;
    }
    this.paginator.pageSize = this.pageSize;
    this.paginator.firstPage();
    this.pageIndex = 0;
    this.persistFilterState();
  }

  private restoreFilters(): void {
    const savedFilter = loadEmployeeListFilter();
    this.usernameFilter = (savedFilter.username ?? '').trim();
    this.emailFilter = (savedFilter.email ?? '').trim();
    this.pageSize = this.normalizePageSize(
      savedFilter.pageSize ?? DEFAULT_PAGE_SIZE
    );
    this.pageIndex = savedFilter.pageIndex ?? 0;
  }

  private loadEmployees(): void {
    this.dataSource.data = this.getFilteredEmployees();
  }

  private reloadAndResetToFirstPage(): void {
    this.dataSource.data = this.getFilteredEmployees();
    if (this.paginator) {
      this.paginator.firstPage();
      this.pageIndex = 0;
    }
  }

  private getFilteredEmployees(): Employee[] {
    return this.employeeService
      .getEmployees()
      .filter((employee) => this.matchesFilters(employee));
  }

  private matchesFilters(employee: Employee): boolean {
    const usernameQuery = this.usernameFilter.trim().toLowerCase();
    const emailQuery = this.emailFilter.trim().toLowerCase();
    const username = (employee.username ?? '').toLowerCase();
    const email = (employee.email ?? '').toLowerCase();
    return username.includes(usernameQuery) && email.includes(emailQuery);
  }

  private setupSorting(): void {
    this.dataSource.sortingDataAccessor = (
      employee: Employee,
      property: string
    ): string | number => {
      switch (property) {
        case 'name':
          return `${employee.firstName ?? ''} ${employee.lastName ?? ''}`
            .trim()
            .toLowerCase();
        case 'id':
          return employee.id ?? 0;
        case 'username':
          return (employee.username ?? '').toLowerCase();
        case 'email':
          return (employee.email ?? '').toLowerCase();
        case 'birthDate': {
          const time = new Date(employee.birthDate).getTime();
          return Number.isNaN(time) ? 0 : time;
        }
        case 'basicSalary':
          return employee.basicSalary ?? 0;
        case 'status':
          return (employee.status ?? '').toLowerCase();
        case 'group':
          return (employee.group ?? '').toLowerCase();
        case 'description':
          return String(employee.description ?? '').toLowerCase();
        default:
          return '';
      }
    };
  }

  private persistFilterState(): void {
    saveEmployeeListFilter({
      username: this.usernameFilter,
      email: this.emailFilter,
      pageSize: this.pageSize,
      pageIndex: this.pageIndex,
    });
  }

  private normalizePageSize(pageSize: number): number {
    const allowed = PAGE_SIZE_OPTIONS as readonly number[];
    return allowed.includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE;
  }

  private clampPageIndex(pageIndex: number): number {
    if (!this.paginator) {
      return 0;
    }
    const lastPageIndex = Math.max(0, this.paginator.getNumberOfPages() - 1);
    return Math.min(Math.max(0, pageIndex), lastPageIndex);
  }
}