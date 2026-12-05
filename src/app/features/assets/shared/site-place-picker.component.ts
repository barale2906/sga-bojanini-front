import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PermissionDirective } from '../../../shared/directives/permission.directive';
import { AssetCatalogStore } from '../asset-catalog.store';
import { ManageSitesButtonComponent } from '../../../shared/sites/manage-sites-button.component';
import { SitePlace } from '../../../shared/sites/site.model';
import { AssetPlaceDialogComponent } from '../dialogs/asset-catalog-dialogs.component';

/**
 * Selección de ubicación en dos pasos: Sede → Sitio. El valor (id del sitio)
 * se escribe en `placeControl`; la sede es solo un filtro visual.
 * Sin salir del formulario se pueden gestionar las sedes (permisos `sedes.*`) y
 * crear sitios (`activos_catalogos.crear`).
 */
@Component({
  selector: 'app-site-place-picker',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatSelectModule, MatButtonModule, MatIconModule, MatTooltipModule, PermissionDirective, ManageSitesButtonComponent],
  template: `
    <div class="picker">
      <mat-form-field appearance="outline">
        <mat-label>Sede{{ required ? ' *' : '' }}</mat-label>
        <mat-select [value]="siteId()" (selectionChange)="onSite($event.value)">
          @for (s of store.sites(); track s.id) {
            <mat-option [value]="s.id">{{ s.name }}</mat-option>
          }
        </mat-select>
        <app-manage-sites-button matSuffix (managed)="onSitesManaged($event)"></app-manage-sites-button>
        @if (!store.sites().length) {
          <mat-hint>No hay sedes activas. Créela en «Gestionar sedes».</mat-hint>
        }
      </mat-form-field>
      <mat-form-field appearance="outline">
        <mat-label>Sitio{{ required ? ' *' : '' }}</mat-label>
        <mat-select [formControl]="placeControl">
          @for (p of store.placesOf(siteId()); track p.id) {
            <mat-option [value]="p.id" [disabled]="p.id === excludePlaceId">{{ p.name }}</mat-option>
          }
        </mat-select>
        @if (siteId()) {
          <button *sgaPermission="'activos_catalogos.crear'" mat-icon-button matSuffix type="button"
                  matTooltip="Nuevo sitio en esta sede" (click)="$event.stopPropagation(); createPlace()">
            <mat-icon>add</mat-icon>
          </button>
        }
        @if (!siteId()) {
          <mat-hint>Seleccione primero la sede</mat-hint>
        } @else if (!store.placesOf(siteId()).length) {
          <mat-hint>La sede no tiene sitios activos. Créelo con el botón +</mat-hint>
        }
      </mat-form-field>
    </div>
  `,
  styles: [`.picker { display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; } @media (max-width:600px) { .picker { grid-template-columns:1fr; } }`],
})
export class SitePlacePickerComponent implements OnInit {
  store = inject(AssetCatalogStore);
  private dialog = inject(MatDialog);

  @Input({ required: true }) placeControl!: FormControl<number | null>;
  @Input() required = true;
  /** Sitio actual (no seleccionable como destino). */
  @Input() excludePlaceId: number | null = null;

  siteId = signal<number | null>(null);

  ngOnInit(): void {
    this.siteId.set(this.store.siteOfPlace(this.placeControl.value));
  }

  onSite(siteId: number): void {
    this.siteId.set(siteId);
    this.placeControl.setValue(null);
    this.placeControl.markAsTouched();
  }

  /** Recarga las sedes; queda elegida la recién creada y se descarta la que ya no esté. */
  onSitesManaged(createdId: number | null): void {
    this.store.load(true).subscribe(() => {
      const wanted = createdId ?? this.siteId();
      if (!this.store.sites().some(s => s.id === wanted)) {
        if (this.siteId() !== null) this.clear();
      } else if (wanted !== this.siteId()) {
        this.onSite(wanted!);
      }
    });
  }

  private clear(): void {
    this.siteId.set(null);
    this.placeControl.setValue(null);
  }

  createPlace(): void {
    const current = this.store.sites().find(s => s.id === this.siteId());
    if (!current) return;
    this.dialog.open(AssetPlaceDialogComponent, { data: { site: current, place: null }, width: '480px' })
      .afterClosed().subscribe((place: SitePlace | null) => {
        if (!place) return;
        this.store.load(true).subscribe(() => {
          this.placeControl.setValue(place.id);
          this.placeControl.markAsTouched();
        });
      });
  }
}
