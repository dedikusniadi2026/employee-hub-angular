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
import { Subject, take } from 'rxjs';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import Swal from 'sweetalert2';

import { Employee } from '../../models/employee';
import { EmployeeService } from '../../services/employee.service';
import { EditEmployeeComponent } from '../edit-employee/edit-employee.component';
import {
  APP_ROUTES,
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
} from '../../constants/employee.constants';
import {
  loadEmployeeListFilter,
  saveEmployeeListFilter,
} from '../../utils/employee-filter.storage';
import {
  showEmployeeDeletedToast,
  showEmployeeUpdatedToast,
} from '../../utils/employee-toast';
import { LucideIconComponent } from '../../shared/lucide-icon.component';

const EDIT_EMPLOYEE_DIALOG_ID = 'edit-employee-dialog';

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
  private readonly dialog = inject(MatDialog);
  private readonly destroy$ = new Subject<void>();

  readonly displayedColumns = [
    'id',
    'username',
    'name',
    'email',
    'status',
    'group',
    'action',
  ] as const;

  readonly pageSizeOptions = PAGE_SIZE_OPTIONS;

  dataSource = new MatTableDataSource<Employee>();

  usernameFilter = '';
  emailFilter = '';
  pageSize = DEFAULT_PAGE_SIZE;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  ngOnInit(): void {
    this.restoreFilters();
    this.setupSorting();
    this.loadEmployees();
  }

  ngAfterViewInit(): void {
    this.connectTableHelpers();
    if (this.paginator) {
      this.paginator.pageSize = this.pageSize;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  navigateToAddEmployee(): void {
    this.router.navigate([APP_ROUTES.addEmployee]);
  }

  viewDetail(employee: Employee): void {
    this.router.navigate([APP_ROUTES.employeeDetail(employee.id)]);
  }

  editEmployee(employee: Employee): void {
    if (this.dialog.getDialogById(EDIT_EMPLOYEE_DIALOG_ID)) {
      return;
    }

    // FIX: clone Date juga, jangan cuma spread
    const employeeCopy: Employee = {
      ...employee,
      birthDate: new Date(employee.birthDate),
    };

    const dialogRef = this.dialog.open(EditEmployeeComponent, {
      id: EDIT_EMPLOYEE_DIALOG_ID,
      width: '900px',
      disableClose: true,
      data: { employee: employeeCopy },
    });

    // FIX: jangan pakai takeUntil(destroy$) untuk dialog.
    // afterClosed sudah complete sendiri. Kalau pakai destroy$,
    // hasil edit bisa hilang kalau component ke-destroy dulu.
    dialogRef
      .afterClosed()
      .pipe(take(1))
      .subscribe((result) => {
        if (!result) {
          return;
        }

        const updatedEmployee = result as Employee;

        // FIX: tangkap throw dari service (username duplikat)
        try {
          this.employeeService.updateEmployee(updatedEmployee);
        } catch (e: any) {
          this.toastr.error(
            e?.message ?? 'Gagal update employee',
            'Error'
          );
          return;
        }

        this.refreshTable(true);
        showEmployeeUpdatedToast(this.toastr, updatedEmployee);
      });
  }

  deleteEmployee(employee: Employee): void {
    Swal.fire({
      title: 'Hapus data karyawan?',
      text: `${employee.firstName} ${employee.lastName} akan dihapus dari daftar karyawan.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ya, hapus',
      cancelButtonText: 'Batal',
      reverseButtons: true,
      focusCancel: true,
      buttonsStyling: false,
      iconColor: '#d92d20',
      width: 420,
      padding: '28px',
      backdrop: 'rgba(16, 37, 68, 0.48)',
      customClass: {
        popup: 'delete-confirm-popup',
        title: 'delete-confirm-title',
        htmlContainer: 'delete-confirm-message',
        icon: 'delete-confirm-icon',
        actions: 'delete-confirm-actions',
        confirmButton: 'delete-confirm-button',
        cancelButton: 'delete-cancel-button',
      },
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this.employeeService.deleteEmployee(employee.id);
      this.refreshTable(true);
      showEmployeeDeletedToast(this.toastr, employee);
    });
  }

  applyFilter(): void {
    this.usernameFilter = this.usernameFilter.trim();
    this.emailFilter = this.emailFilter.trim();

    saveEmployeeListFilter({
      username: this.usernameFilter,
      email: this.emailFilter,
    });

    this.dataSource.data = this.getFilteredEmployees();
    this.connectTableHelpers();
    this.paginator?.firstPage();
  }

  clearFilters(): void {
    this.usernameFilter = '';
    this.emailFilter = '';
    this.applyFilter();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    // Simpan pageSize juga supaya tidak balik ke 10 tiap balik ke List
    saveEmployeeListFilter({
      username: this.usernameFilter,
      email: this.emailFilter,
      pageSize: this.pageSize,
    });
  }

  changePageSize(): void {
    if (!this.paginator) {
      return;
    }
    this.paginator.pageSize = this.pageSize;
    this.paginator.firstPage();
    saveEmployeeListFilter({
      username: this.usernameFilter,
      email: this.emailFilter,
      pageSize: this.pageSize,
    });
  }
  
  private restoreFilters(): void {
  const savedFilter = loadEmployeeListFilter();
  this.usernameFilter = (savedFilter.username ?? '').trim();
  this.emailFilter = (savedFilter.email ?? '').trim();
  this.pageSize = savedFilter.pageSize ?? DEFAULT_PAGE_SIZE;
}

  private loadEmployees(): void {
    this.dataSource.data = this.getFilteredEmployees();
  }

  private refreshTable(keepPage = true): void {
    const pageIndex = this.paginator?.pageIndex ?? 0;
    this.dataSource.data = this.getFilteredEmployees();
    this.connectTableHelpers();

    if (!this.paginator) {
      return;
    }

    if (!keepPage) {
      this.paginator.firstPage();
      return;
    }

    const lastPageIndex = Math.max(0, this.paginator.getNumberOfPages() - 1);
    this.paginator.pageIndex = Math.min(pageIndex, lastPageIndex);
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
    // FIX: tanpa any, pakai switch eksplisit supaya typo ketahuan di compile
    this.dataSource.sortingDataAccessor = (
      employee: Employee,
      property: string
    ) => {
      switch (property) {
        case 'name':
          return `${employee.firstName ?? ''} ${employee.lastName ?? ''}`
            .trim()
            .toLowerCase();
        case 'id':
          return employee.id;
        case 'username':
          return (employee.username ?? '').toLowerCase();
        case 'email':
          return (employee.email ?? '').toLowerCase();
        case 'status':
          return (employee.status ?? '').toLowerCase();
        case 'group':
          return (employee.group ?? '').toLowerCase();
        case 'basicSalary':
          return employee.basicSalary;
        default:
          return '';
      }
    };
  }

  private connectTableHelpers(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }
}