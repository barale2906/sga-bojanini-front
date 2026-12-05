import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormErrorsComponent } from '../components/form-errors/form-errors.component';
import { Site } from './site.model';
import { SitesService } from './sites.service';

/** Alta (data null) o edición de una sede. Se cierra con la sede guardada. */
@Component({
  selector: 'app-site-form-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatSlideToggleModule, FormErrorsComponent,
  ],
  template: `
    <h2 mat-dialog-title>{{ site ? 'Editar sede' : 'Nueva sede' }}</h2>
    <mat-dialog-content>
      <app-form-errors [errors]="errors()"></app-form-errors>
      <form [formGroup]="form" class="form" (ngSubmit)="save()">
        <mat-form-field appearance="outline">
          <mat-label>Nombre *</mat-label>
          <input matInput formControlName="name" maxlength="120" placeholder="Clínica, Edificio 2…">
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Dirección</mat-label>
          <input matInput formControlName="address" maxlength="255">
        </mat-form-field>
        @if (site) {
          <mat-slide-toggle formControlName="is_active" color="primary">Activa</mat-slide-toggle>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="null">Cancelar</button>
      <button mat-raised-button color="primary" (click)="save()" [disabled]="form.invalid || saving()">Guardar</button>
    </mat-dialog-actions>
  `,
  styles: [`.form { display:flex; flex-direction:column; gap:0.25rem; padding-top:0.5rem; min-width:400px; }
    @media (max-width:600px) { .form { min-width:0; } }`],
})
export class SiteFormDialogComponent {
  site: Site | null = inject(MAT_DIALOG_DATA);
  private ref = inject(MatDialogRef<SiteFormDialogComponent, Site | null>);
  private svc = inject(SitesService);
  private fb = inject(FormBuilder);

  saving = signal(false);
  errors = signal<string[]>([]);

  form = this.fb.group({
    name: [this.site?.name ?? '', [Validators.required, Validators.maxLength(120)]],
    address: [this.site?.address ?? '', Validators.maxLength(255)],
    is_active: [this.site?.is_active ?? true],
  });

  save(): void {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.errors.set([]);

    const v = this.form.getRawValue();
    this.svc.save({ name: v.name!.trim(), address: v.address?.trim() || null, is_active: v.is_active! }, this.site?.id)
      .subscribe({
        next: res => this.ref.close(res.data),
        error: err => {
          this.saving.set(false);
          this.errors.set(err.status === 422
            ? Object.values(err.error?.errors ?? {}).flat() as string[]
            : [err.error?.message ?? 'No fue posible guardar la sede.']);
        },
      });
  }
}
