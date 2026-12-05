import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PermissionDirective } from '../directives/permission.directive';
import { SiteManagerDialogComponent } from './site-manager-dialog.component';

/**
 * Botón que abre la gestión de sedes: de icono junto al campo donde se elige
 * una, o con texto (`label`) en la barra de un listado. Se ofrece a quien
 * pueda crear, editar o eliminar sedes.
 */
@Component({
  selector: 'app-manage-sites-button',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, PermissionDirective],
  template: `
    <ng-container *sgaPermission="['sedes.crear', 'sedes.editar', 'sedes.eliminar']">
      @if (label) {
        <button mat-stroked-button type="button" matTooltip="Gestionar sedes" (click)="open()">
          <mat-icon>edit_location_alt</mat-icon> {{ label }}
        </button>
      } @else {
        <button mat-icon-button type="button" matTooltip="Gestionar sedes" aria-label="Gestionar sedes"
                (click)="$event.stopPropagation(); open()">
          <mat-icon>edit_location_alt</mat-icon>
        </button>
      }
    </ng-container>
  `,
})
export class ManageSitesButtonComponent {
  private dialog = inject(MatDialog);

  @Input() label = '';

  /** Al cerrar la gestión: id de la sede recién creada, si la hubo. */
  @Output() managed = new EventEmitter<number | null>();

  open(): void {
    this.dialog.open(SiteManagerDialogComponent, { width: '640px', maxWidth: '96vw', disableClose: true })
      .afterClosed().subscribe((createdId: number | null) => this.managed.emit(createdId ?? null));
  }
}
