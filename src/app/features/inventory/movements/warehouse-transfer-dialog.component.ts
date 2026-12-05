import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { finalize } from 'rxjs';
import { InventoryService, StockSummary, BatchDetail, MovementDocument } from '../inventory.service';
import { MovementPdfService } from '../../../shared/services/movement-pdf.service';
import { MovementConfirmDialogComponent, MovementConfirmResult, MovementDialogResult } from './movement-confirm-dialog.component';
import { MovementPdfSignature } from '../../../shared/services/movement-pdf.service';
import { WarehouseService, Warehouse, Location } from '../../warehouse/warehouse.service';
import { CatalogService, Product, ProductVariant } from '../../catalog/catalog.service';
import { FormErrorsComponent } from '../../../shared/components/form-errors/form-errors.component';
import { ProductSearchComponent } from '../../../shared/components/product-search/product-search.component';
import { MatTooltipModule } from '@angular/material/tooltip';

export interface WarehouseTransferDialogData {
  warehouses: Warehouse[];
  products: Product[];
  inventorySvc: InventoryService;
  catalogSvc: CatalogService;
}

@Component({
  selector: 'app-warehouse-transfer-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatDividerModule, MatTooltipModule,
    FormErrorsComponent, ProductSearchComponent,
  ],
  templateUrl: './warehouse-transfer-dialog.component.html',
  styleUrl: './warehouse-transfer-dialog.component.scss',
})
export class WarehouseTransferDialogComponent implements OnInit {
  data: WarehouseTransferDialogData = inject(MAT_DIALOG_DATA);
  private ref    = inject(MatDialogRef<WarehouseTransferDialogComponent>);
  private fb     = inject(FormBuilder);
  private wSvc   = inject(WarehouseService);
  private pdfSvc = inject(MovementPdfService);
  private dialog = inject(MatDialog);

  saving = signal(false);
  errors = signal<string[]>([]);

  locationsFrom  = signal<Location[]>([]);
  locationsTo    = signal<Location[]>([]);
  loadingLocFrom = signal(false);
  loadingLocTo   = signal(false);

  stockSummary  = signal<StockSummary | null>(null);
  loadingStock  = signal(false);

  _selectedProductFull = signal<Product | null>(null);
  /** ID del genérico seleccionado — usado para consultar stock/lotes (no va en el payload) */
  _genericProductId    = signal<number | null>(null);
  variants             = signal<ProductVariant[]>([]);
  loadingVariants      = signal(false);

  onProductSelected(product: Product | null): void {
    this._selectedProductFull.set(product);
    this._genericProductId.set(product?.id ?? null);
    // Limpiar variante y stock al cambiar producto
    this.form.patchValue({ product_variant_id: null });
    this.variants.set([]);
    this.stockSummary.set(null);
    this.exitableLotes.set([]);
    if (!product) return;
    this.loadingVariants.set(true);
    this.data.catalogSvc.getVariants(product.id).subscribe({
      next: r => {
        const activos = (r.data ?? []).filter(v => v.is_active);
        this.variants.set(activos);
        if (activos.length === 1) {
          this.form.patchValue({ product_variant_id: activos[0].id });
        }
        this.loadingVariants.set(false);
      },
      error: () => this.loadingVariants.set(false),
    });
  }

  /** Lotes vigentes (no vencidos) disponibles para transferir */
  exitableLotes    = signal<BatchDetail[]>([]);
  loadingExitable  = signal(false);
  checkingExpired  = signal(false);
  /** true si el producto no tiene stock vigente pero sí stock vencido en el almacén de origen */
  expiredOnly   = signal(false);

  readonly today = new Date().toISOString().split('T')[0];

  form = this.fb.group({
    warehouse_from_id:  [null as number | null, Validators.required],
    location_from_id:   [null as number | null, Validators.required],
    product_variant_id: [null as number | null, Validators.required],
    warehouse_to_id:    [null as number | null, Validators.required],
    location_to_id:     [null as number | null, Validators.required],
    quantity:           [null as number | null, [Validators.required, Validators.min(0.001)]],
    movement_date:      [''],
    reason:             [''],
  });

  ngOnInit(): void {
    const locFrom = this.form.get('location_from_id')!;
    const locTo   = this.form.get('location_to_id')!;
    locFrom.disable();
    locTo.disable();

    this.form.get('warehouse_from_id')!.valueChanges.subscribe(wId => {
      locFrom.setValue(null, { emitEvent: false });
      locFrom.disable();
      this.locationsFrom.set([]);
      this.stockSummary.set(null);
      if (wId) this._loadLocations(Number(wId), 'from');
    });

    this.form.get('warehouse_to_id')!.valueChanges.subscribe(wId => {
      locTo.setValue(null, { emitEvent: false });
      locTo.disable();
      this.locationsTo.set([]);
      if (wId) this._loadLocations(Number(wId), 'to');
    });

    this.form.get('product_variant_id')!.valueChanges.subscribe(() => this._loadStock());
    this.form.get('warehouse_from_id')!.valueChanges.subscribe(() => {
      this.stockSummary.set(null);
      this.exitableLotes.set([]);
      this._loadStock();
    });
  }

  private _loadLocations(warehouseId: number, side: 'from' | 'to'): void {
    if (side === 'from') this.loadingLocFrom.set(true);
    else this.loadingLocTo.set(true);

    this.wSvc.getWarehouseLocations(warehouseId)
      .pipe(finalize(() => {
        if (side === 'from') this.loadingLocFrom.set(false);
        else this.loadingLocTo.set(false);
      }))
      .subscribe({
        next: r => {
          if (side === 'from') {
            this.locationsFrom.set(r.data);
            this.form.get('location_from_id')!.enable();
          } else {
            this.locationsTo.set(r.data);
            this.form.get('location_to_id')!.enable();
          }
        },
        error: () => {},
      });
  }

  private _loadStock(): void {
    const wId      = this.form.get('warehouse_from_id')?.value;
    const variantId = this.form.get('product_variant_id')?.value;
    const genericId = this._genericProductId();
    this.expiredOnly.set(false);
    this.exitableLotes.set([]);
    // Se requiere almacén + variante seleccionada para consultar stock
    if (!wId || !variantId || !genericId) { this.stockSummary.set(null); return; }

    this.loadingStock.set(true);
    this.stockSummary.set(null);

    // getStockSummary y getProductBatches operan sobre el genérico (FEFO entre marcas)
    this.data.inventorySvc.getStockSummary(Number(wId), Number(genericId))
      .pipe(finalize(() => this.loadingStock.set(false)))
      .subscribe({
        next: r => this.stockSummary.set(r.data),
        error: () => this.stockSummary.set(null),
      });

    this.loadingExitable.set(true);
    this.data.inventorySvc.getProductBatches(Number(genericId), true)
      .pipe(finalize(() => this.loadingExitable.set(false)))
      .subscribe({
        next: r => {
          const available = r.data.filter(b => b.status === 'active' && b.quantity_available > 0);
          this.exitableLotes.set(available);
          if (available.length === 0) this._checkExpiredOnly(Number(genericId));
        },
        error: () => this.exitableLotes.set([]),
      });
  }

  /** Verifica si un producto sin stock vigente tiene, en cambio, stock vencido en el almacén. */
  private _checkExpiredOnly(genericId: number): void {
    this.checkingExpired.set(true);
    this.data.inventorySvc.getProductBatches(genericId)
      .pipe(finalize(() => this.checkingExpired.set(false)))
      .subscribe({
        next: r => this.expiredOnly.set(r.data.some(b => b.quantity_available > 0)),
        error: () => {},
      });
  }

  /** Cantidad realmente disponible para transferir (lotes vigentes, no vencidos). */
  get exitableQty(): number {
    return this.exitableLotes().reduce((sum, b) => sum + b.quantity_available, 0);
  }

  get stockStatusClass(): 'ok' | 'warn' | 'danger' | 'none' {
    const s = this.stockSummary();
    if (!s) return 'none';
    const exitable = this.exitableQty;
    if (exitable === 0) return 'danger';
    const qty = Number(this.form.get('quantity')?.value) || 0;
    if (qty > 0 && qty > exitable) return 'danger';
    return 'ok';
  }

  get hasNoStock(): boolean {
    if (this.stockSummary() === null) return false;
    if (this.loadingExitable() || this.checkingExpired()) return false;
    return this.exitableQty === 0;
  }

  get isReady(): boolean {
    const v = this.form.getRawValue();
    if (!v.warehouse_from_id || !v.location_from_id) return false;
    if (!this._genericProductId() || !v.product_variant_id) return false;
    if (!v.warehouse_to_id || !v.location_to_id) return false;
    if (!v.quantity || v.quantity <= 0) return false;
    if (this.loadingStock() || this.loadingExitable() || this.checkingExpired()) return false;
    if (this.hasNoStock) return false;
    if (Number(v.quantity) > this.exitableQty) return false;
    return true;
  }

  save(): void {
    if (!this.isReady || this.saving()) return;
    this.errors.set([]);
    this.saving.set(true);

    const v = this.form.getRawValue();
    // Nuevo formato con items[]
    const payload = {
      warehouse_from_id: v.warehouse_from_id,
      warehouse_to_id:   v.warehouse_to_id,
      movement_date:     v.movement_date || undefined,
      reason:            v.reason || undefined,
      items: [{
        product_variant_id: v.product_variant_id,
        location_from_id:   v.location_from_id,
        location_to_id:     v.location_to_id,
        quantity:           Number(v.quantity),
      }],
    };

    this.data.inventorySvc.transfer(payload).subscribe({
      next: res => {
        // POST /movements/transfer devuelve MovementDocumentResource
        const document: MovementDocument = res.data;
        const movements = document.movements ?? [];
        const wFrom = this.data.warehouses.find(w => w.id === v.warehouse_from_id);
        const wTo   = this.data.warehouses.find(w => w.id === v.warehouse_to_id);

        const printAndClose = (
          deliveredBy: MovementPdfSignature | null,
          receivedBy:  MovementPdfSignature | null,
        ) => {
          this.pdfSvc.generateAndPrint({
            movement_type:     'transfer',
            doc_id:            document.id,
            doc_number:        document.document_number,
            date:              document.movement_date ?? document.created_at,
            user_name:         document.user_name,
            warehouse_name:    wFrom?.name ?? `Almacén ${v.warehouse_from_id}`,
            warehouse_to_name: wTo?.name   ?? `Almacén ${v.warehouse_to_id}`,
            reason:            v.reason || null,
            lines: movements.map(m => ({
              product_name:    m.product_name ?? '',
              lot_number:      m.batch_lot_number ?? null,
              expiration_date: m.batch_expiration_date ?? null,
              quantity:        m.quantity,
            })),
            delivered_by: deliveredBy,
            received_by:  receivedBy,
          });
          this.saving.set(false);
          this.ref.close(true);
        };

        const needsSignature = document.status === 'pending_signature';

        if (!needsSignature) {
          printAndClose(null, null);
          return;
        }

        this.saving.set(false);
        const dialogRef = this.dialog.open(MovementConfirmDialogComponent, {
          width: '560px',
          maxWidth: '96vw',
          disableClose: true,
          data: {
            document_id:   document.id,
            movements:     movements.map(m => ({
              id:               m.id,
              product_name:     m.product_name ?? null,
              batch_lot_number: m.batch_lot_number ?? null,
              quantity:         m.quantity,
              movement_type:    m.movement_type ?? 'transfer',
            })),
            warehouseName: wFrom?.name ?? `Almacén ${v.warehouse_from_id}`,
            inventorySvc:  this.data.inventorySvc,
          },
        });

        dialogRef.afterClosed().subscribe((result: MovementDialogResult) => {
          if (result && 'confirmed' in result) {
            printAndClose(result.delivered_by, result.received_by);
          } else {
            this.ref.close(!!result && 'deferred' in result);
          }
        });
      },
      error: err => {
        this.saving.set(false);
        if (err.status === 422) {
          this.errors.set(Object.values(err.error?.errors || {}).flat() as string[]);
        } else if (err.status === 409 && err.error?.error_code === 'EXPIRED_STOCK') {
          this.errors.set([err.error?.message || 'El producto solo tiene stock vencido en este almacén. Gestione el lote vencido mediante una devolución, un ajuste o una baja por vencimiento antes de continuar.']);
        } else if (err.status === 409) {
          this.errors.set([err.error?.message || 'Stock insuficiente para realizar la transferencia.']);
        } else {
          this.errors.set([err.error?.message || 'Ocurrió un error inesperado. Intenta nuevamente.']);
        }
      },
    });
  }

  formatQty(v: number | undefined): string {
    return v !== undefined ? v.toLocaleString('es-CO') : '—';
  }

}
