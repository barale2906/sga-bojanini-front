import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { WarehouseService, Warehouse } from '../warehouse.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PermissionDirective } from '../../../shared/directives/permission.directive';
import { ManageSitesButtonComponent } from '../../../shared/sites/manage-sites-button.component';
import { Site } from '../../../shared/sites/site.model';
import { SitesService } from '../../../shared/sites/sites.service';
import { WarehouseDetailFormComponent } from './warehouse-detail-form.component';

type PageView = 'list' | 'form';

@Component({
  selector: 'app-warehouse-page',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatTableModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatTooltipModule,
    PageHeaderComponent, LoadingSpinnerComponent, PermissionDirective, ManageSitesButtonComponent,
    WarehouseDetailFormComponent,
  ],
  templateUrl: './warehouse-page.component.html',
  styleUrl: './warehouse-page.component.scss',
})
export class WarehousePageComponent implements OnInit {
  private svc    = inject(WarehouseService);
  private sitesSvc = inject(SitesService);
  private dialog = inject(MatDialog);
  private snack  = inject(MatSnackBar);
  private fb     = inject(FormBuilder);

  warehouses = signal<Warehouse[]>([]);
  loading    = signal(false);
  sites      = signal<Site[]>([]);
  /** Si el listado mostrado se pidió con algún filtro. */
  filtered   = signal(false);

  view               = signal<PageView>('list');
  editingWarehouseId = signal<number | null>(null); // null = create

  whCols    = ['actions', 'name', 'site', 'address', 'is_active'];
  whFilters = this.fb.group({ search: [''], site_id: [null as number | null], is_active: [''] });

  ngOnInit(): void {
    this.loadSites();
    this.loadWarehouses();
    this.whFilters.get('site_id')!.valueChanges
      .subscribe(() => this.loadWarehouses());
    this.whFilters.get('search')!.valueChanges
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => this.loadWarehouses());
    this.whFilters.get('is_active')!.valueChanges
      .subscribe(() => this.loadWarehouses());
  }

  loadWarehouses(): void {
    this.loading.set(true);
    // getRawValue: cuando avisa un control, `whFilters.value` todavía tiene el
    // valor anterior y el listado se filtraba con la selección previa.
    const { search, site_id, is_active } = this.whFilters.getRawValue();
    this.filtered.set(!!(search || site_id || is_active));
    this.svc.getWarehouses({ search: search || undefined, site_id, is_active: is_active || undefined }).subscribe({
      next: r => { this.warehouses.set(r.data ?? []); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  /** Solo alimenta el filtro: si falla, el listado sigue disponible. */
  loadSites(): void {
    this.sitesSvc.list().subscribe({
      next: r => {
        this.sites.set(r.data ?? []);
        this.dropMissingSiteFilter();
      },
      error: () => this.sites.set([]),
    });
  }

  /** Tras gestionar sedes cambian el filtro y los nombres del listado. */
  onSitesManaged(): void {
    this.loadSites();
    this.loadWarehouses();
  }

  /** Quita el filtro por una sede que ya no existe (esto recarga el listado). */
  private dropMissingSiteFilter(): void {
    const control = this.whFilters.get('site_id')!;
    if (control.value && !this.sites().some(s => s.id === control.value)) control.setValue(null);
  }

  openCreate(): void {
    this.editingWarehouseId.set(null);
    this.view.set('form');
  }

  openDetail(wh: Warehouse): void {
    this.editingWarehouseId.set(wh.id);
    this.view.set('form');
  }

  onSaved(): void {
    this.view.set('list');
    this.loadSites();
    this.loadWarehouses();
  }

  onBack(): void {
    this.view.set('list');
    // En el formulario pudieron cambiar las sedes.
    this.loadSites();
    this.loadWarehouses();
  }

  deleteWarehouse(wh: Warehouse): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Eliminar almacén', message: `¿Eliminar "${wh.name}" y todas sus zonas y ubicaciones?`, confirmColor: 'warn' },
      width: '420px',
    }).afterClosed().subscribe(ok => {
      if (ok) this.svc.deleteWarehouse(wh.id).subscribe({
        next: () => { this.snack.open('Almacén eliminado', 'OK', { duration: 3000 }); this.loadWarehouses(); },
        error: err => this.snack.open(err.error?.message ?? 'Error al eliminar el almacén', 'OK', { duration: 6000 }),
      });
    });
  }
}
