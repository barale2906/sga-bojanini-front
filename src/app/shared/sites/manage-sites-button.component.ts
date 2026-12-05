import { Component, EventEmitter, Output, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PermissionDirective } from '../directives/permission.directive';
import { SiteManagerDialogComponent } from './site-manager-dialog.component';
import { MANAGE_SITE_PERMISSIONS } from './site.model';

/** Botón que abre la gestión de sedes desde el campo donde se elige una. */
@Component({
  selector: 'app-manage-sites-button',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, PermissionDirective],
  template: `
    <button *sgaPermission="permissions" mat-icon-button type="button" matTooltip="Gestionar sedes"
            aria-label="Gestionar sedes" (click)="$event.stopPropagation(); open()">
      <mat-icon>edit_location_alt</mat-icon>
    </button>
  `,
})
export class ManageSitesButtonComponent {
  private dialog = inject(MatDialog);

  readonly permissions = MANAGE_SITE_PERMISSIONS;

  /** Al cerrar la gestión: id de la sede recién creada, si la hubo. */
  @Output() managed = new EventEmitter<number | null>();

  open(): void {
    this.dialog.open(SiteManagerDialogComponent, { width: '640px', maxWidth: '96vw', disableClose: true })
      .afterClosed().subscribe((createdId: number | null) => this.managed.emit(createdId ?? null));
  }
}
