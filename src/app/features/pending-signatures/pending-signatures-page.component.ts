import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InventoryService, MovementDocument } from '../inventory/inventory.service';
import { MovementConfirmDialogComponent } from '../inventory/movements/movement-confirm-dialog.component';
import { Warehouse, WarehouseService } from '../warehouse/warehouse.service';
import { AuthService } from '../../core/services/auth.service';
import { PendingSignatureService } from '../../core/services/pending-signature.service';
import { PaginationMeta } from '../../core/models/api-response.model';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { DateFormatPipe } from '../../shared/pipes/date-format.pipe';
import { ReceptionSignDialogComponent } from './reception-sign-dialog.component';
import { ageLabel, documentTypeLabel } from './pending-labels';

const MIN_CANCEL_REASON = 5;

/** Movimientos sin firmar: los que debo recibir y los de mis almacenes. */
@Component({
  selector: 'app-pending-signatures-page',
  standalone: true,
  imports: [
    CommonModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatPaginatorModule,
    MatSelectModule, LoadingSpinnerComponent, PageHeaderComponent, DateFormatPipe,
  ],
  templateUrl: './pending-signatures-page.component.html',
  styleUrl: './pending-signatures-page.component.scss',
})
export class PendingSignaturesPageComponent implements OnInit {
  private inventory = inject(InventoryService);
  private warehouseSvc = inject(WarehouseService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);
  protected auth = inject(AuthService);
  protected pending = inject(PendingSignatureService);

  assigned = signal<MovementDocument[]>([]);
  documents = signal<MovementDocument[]>([]);
  meta = signal<PaginationMeta>({ current_page: 1, last_page: 1, per_page: 25, total: 0 });
  warehouses = signal<Warehouse[]>([]);
  warehouseId = signal<number | null>(null);
  level = signal<'warning' | 'overdue' | null>(null);
  loading = signal(false);

  readonly typeLabel = documentTypeLabel;
  readonly ageLabel = ageLabel;

  get seesWarehouses(): boolean {
    return this.auth.hasPermission('stock.ver');
  }

  ngOnInit(): void {
    if (this.seesWarehouses) {
      this.warehouseSvc.getWarehouses().subscribe({ next: (res) => this.warehouses.set(res.data), error: () => {} });
    }
    this.reload();
  }

  reload(page = this.meta().current_page): void {
    this.pending.refresh();
    this.inventory.getAssignedToMe().subscribe({ next: (res) => this.assigned.set(res.data), error: () => {} });
    if (!this.seesWarehouses) return;

    this.loading.set(true);
    this.inventory.getPendingSignatures({
      warehouse_id: this.warehouseId() ?? undefined,
      level: this.level() ?? undefined,
      page,
      per_page: this.meta().per_page,
    }).subscribe({
      next: (res) => {
        this.documents.set(res.data);
        this.meta.set(res.meta);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snack.open('No se pudieron cargar los pendientes', 'OK', { duration: 5000 });
      },
    });
  }

  filterByWarehouse(id: number | null): void {
    this.warehouseId.set(id);
    this.reload(1);
  }

  filterByLevel(level: 'warning' | 'overdue' | null): void {
    this.level.set(level);
    this.reload(1);
  }

  onPage(event: PageEvent): void {
    this.meta.update((meta) => ({ ...meta, per_page: event.pageSize }));
    this.reload(event.pageIndex + 1);
  }

  signReception(doc: MovementDocument): void {
    this.dialog
      .open(ReceptionSignDialogComponent, { width: '560px', maxWidth: '96vw', data: { documentId: doc.id } })
      .afterClosed()
      .subscribe((signed) => {
        if (!signed) return;
        this.snack.open(`Recepción de ${doc.document_number} firmada`, 'OK', { duration: 4000 });
        this.reload();
      });
  }

  manage(row: MovementDocument): void {
    this.inventory.getMovementDocument(row.id).subscribe({
      next: ({ data: doc }) => {
        this.dialog
          .open(MovementConfirmDialogComponent, {
            width: '560px',
            maxWidth: '96vw',
            data: {
              document_id: doc.id,
              movements: (doc.movements ?? []).map((m) => ({
                id: m.id, product_name: m.product_name, batch_lot_number: m.batch_lot_number,
                quantity: m.quantity, movement_type: m.movement_type,
              })),
              warehouseName: doc.warehouse_name ?? '',
              inventorySvc: this.inventory,
              deliverySignedBy: doc.signatures?.find((s) => s.role === 'delivered_by')?.signer_name ?? null,
            },
          })
          .afterClosed()
          .subscribe(() => this.reload());
      },
      error: () => this.snack.open('No se pudo abrir el comprobante', 'OK', { duration: 5000 }),
    });
  }

  cancel(doc: MovementDocument): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        width: '460px',
        data: {
          title: `Anular ${doc.document_number}`,
          message: 'El comprobante se conserva como anulado y el producto vuelve a estar disponible.',
          confirmText: 'Anular',
          cancelText: 'Volver',
          notesLabel: 'Motivo de la anulación (obligatorio)',
        },
      })
      .afterClosed()
      .subscribe((answer) => {
        if (!answer) return;
        if (answer.notes.length < MIN_CANCEL_REASON) {
          this.snack.open(`No se anuló: escriba un motivo de al menos ${MIN_CANCEL_REASON} caracteres.`, 'OK', { duration: 6000 });
          return;
        }
        this.inventory.cancelDocument(doc.id, answer.notes).subscribe({
          next: () => {
            this.snack.open(`${doc.document_number} anulado`, 'OK', { duration: 4000 });
            this.reload();
          },
          error: (err) => this.snack.open(err.error?.message ?? 'No se pudo anular', 'OK', { duration: 6000 }),
        });
      });
  }
}
