import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InventoryService, MovementDocument, PadSignerPayload } from '../inventory/inventory.service';
import { MySignature, MySignatureService } from '../../core/services/my-signature.service';
import { AuthService } from '../../core/services/auth.service';
import { FormErrorsComponent } from '../../shared/components/form-errors/form-errors.component';
import { SignatureCapturePadComponent } from '../../shared/components/signature-capture-pad/signature-capture-pad.component';
import { documentTypeLabel } from './pending-labels';

export interface ReceptionSignDialogData {
  documentId: number;
}

/** Firma de recepción desde el usuario de quien recibe. */
@Component({
  selector: 'app-reception-sign-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatProgressSpinnerModule, FormErrorsComponent, SignatureCapturePadComponent,
  ],
  template: `
    <h2 mat-dialog-title>Firmar recepción</h2>
    <mat-dialog-content>
      @if (document(); as doc) {
        <p>
          <strong>{{ doc.document_number }}</strong> · {{ typeLabel(doc.document_type) }} ·
          {{ doc.warehouse_name }}@if (doc.warehouse_to_name) { → {{ doc.warehouse_to_name }} }
        </p>
        <table class="lines">
          <thead><tr><th>Producto</th><th>Lote</th><th>Cantidad</th></tr></thead>
          <tbody>
            @for (line of doc.movements ?? []; track line.id) {
              <tr><td>{{ line.product_name }}</td><td>{{ line.batch_lot_number ?? '—' }}</td><td>{{ abs(line.quantity) }}</td></tr>
            }
          </tbody>
        </table>

        <app-form-errors [errors]="errors()"></app-form-errors>

        @if (useStored() && mySignature(); as sig) {
          <p>Firmará como <strong>{{ sig.signer_name }}</strong> ({{ sig.document_type }} {{ sig.document_number }}).</p>
          <img class="signature" [src]="sig.signature_data" alt="Mi firma registrada">
          <button mat-button type="button" (click)="useStored.set(false)"><mat-icon>draw</mat-icon> Firmar manualmente</button>
        } @else {
          <form [formGroup]="form">
            <mat-form-field appearance="outline" class="full"><mat-label>Nombre completo *</mat-label>
              <input matInput formControlName="name" maxlength="150"></mat-form-field>
            <mat-form-field appearance="outline" class="full"><mat-label>Documento de identidad *</mat-label>
              <input matInput formControlName="document" maxlength="50"></mat-form-field>
          </form>
          <app-signature-capture-pad #pad></app-signature-capture-pad>
          @if (mySignature()) {
            <button mat-button type="button" (click)="useStored.set(true)"><mat-icon>verified</mat-icon> Usar mi firma registrada</button>
          }
        }
      } @else if (loadError()) {
        <p role="alert">{{ loadError() }}</p>
      } @else {
        <mat-spinner diameter="32"></mat-spinner>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="ref.close(false)">Cerrar</button>
      <button mat-flat-button color="primary" type="button" [disabled]="!document() || saving()" (click)="sign()">
        <mat-icon>check_circle</mat-icon> {{ saving() ? 'Firmando…' : 'Firmar recepción' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .lines { width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: 0.875rem; }
    .lines th, .lines td { text-align: left; padding: 0.35rem 0.5rem; border-bottom: 1px solid #e2e8f0; }
    .signature { display: block; max-width: 260px; max-height: 100px; border: 1px solid #e2e8f0; border-radius: 8px; }
    .full { width: 100%; }
  `],
})
export class ReceptionSignDialogComponent implements OnInit {
  readonly data: ReceptionSignDialogData = inject(MAT_DIALOG_DATA);
  readonly ref = inject(MatDialogRef<ReceptionSignDialogComponent>);
  private inventory = inject(InventoryService);
  private signatures = inject(MySignatureService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);

  @ViewChild('pad') pad?: SignatureCapturePadComponent;

  document = signal<MovementDocument | null>(null);
  mySignature = signal<MySignature | null>(null);
  useStored = signal(false);
  saving = signal(false);
  errors = signal<string[]>([]);
  loadError = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    document: ['', [Validators.required, Validators.maxLength(50)]],
  });

  readonly typeLabel = documentTypeLabel;
  readonly abs = Math.abs;

  ngOnInit(): void {
    this.form.patchValue({ name: this.auth.user()?.name ?? '' });

    this.inventory.getReceptionDocument(this.data.documentId).subscribe({
      next: (res) => this.document.set(res.data),
      error: (err) => this.loadError.set(err.error?.message ?? 'No se pudo cargar el comprobante.'),
    });

    this.signatures.get().subscribe({
      next: (res) => {
        this.mySignature.set(res.data.signature);
        this.useStored.set(!!res.data.signature);
      },
      error: () => {},
    });
  }

  sign(): void {
    if (this.saving()) return;

    let payload: PadSignerPayload | undefined;
    if (!this.useStored()) {
      if (this.form.invalid || !this.pad || this.pad.isEmpty()) {
        this.form.markAllAsTouched();
        this.errors.set(['Complete su nombre, documento y firma.']);
        return;
      }
      payload = { ...this.form.getRawValue(), signature: this.pad.getBase64() };
    }

    this.errors.set([]);
    this.saving.set(true);
    this.inventory.signReception(this.data.documentId, payload).subscribe({
      next: () => this.ref.close(true),
      error: (err) => {
        this.saving.set(false);
        this.errors.set([err.error?.message ?? 'No se pudo registrar la firma.']);
      },
    });
  }
}
