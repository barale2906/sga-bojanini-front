import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ConfirmDialogComponent } from '../components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../components/loading-spinner/loading-spinner.component';
import { PermissionDirective } from '../directives/permission.directive';
import { SiteFormDialogComponent } from './site-form-dialog.component';
import { Site } from './site.model';
import { SitesService } from './sites.service';

/**
 * Gestión de sedes (consultar, crear, editar, desactivar y eliminar) sin salir
 * de la pantalla que la abre. Se cierra con el id de la última sede creada,
 * para que quien la abrió pueda dejarla seleccionada.
 */
@Component({
  selector: 'app-site-manager-dialog',
  standalone: true,
  imports: [
    FormsModule, MatDialogModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatTooltipModule, LoadingSpinnerComponent, PermissionDirective,
  ],
  template: `
    <h2 mat-dialog-title>Sedes</h2>
    <mat-dialog-content>
      <div class="toolbar">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Buscar sede</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Nombre o dirección">
        </mat-form-field>
        <button *sgaPermission="'sedes.crear'" mat-raised-button color="primary" type="button" (click)="openForm()">
          <mat-icon>add</mat-icon> Nueva sede
        </button>
      </div>

      <app-loading-spinner [loading]="loading()" [inline]="true"></app-loading-spinner>

      @for (site of filtered(); track site.id) {
        <div class="site" [class.inactive]="!site.is_active">
          <mat-icon class="site__icon">apartment</mat-icon>
          <div class="site__info">
            <div>
              <strong>{{ site.name }}</strong>
              @if (!site.is_active) { <span class="badge">Inactiva</span> }
            </div>
            <div class="sub">{{ site.address || 'Sin dirección' }}</div>
            <div class="sub">{{ usage(site) }}</div>
          </div>
          <button *sgaPermission="'sedes.editar'" mat-icon-button color="primary" type="button"
                  matTooltip="Editar" aria-label="Editar sede" (click)="openForm(site)"><mat-icon>edit</mat-icon></button>
          <button *sgaPermission="'sedes.eliminar'" mat-icon-button color="warn" type="button"
                  matTooltip="Eliminar" aria-label="Eliminar sede" (click)="remove(site)"><mat-icon>delete</mat-icon></button>
        </div>
      } @empty {
        @if (!loading()) { <p class="empty">{{ search() ? 'Ninguna sede coincide.' : 'Sin sedes registradas.' }}</p> }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="close()">Cerrar</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .toolbar { display:flex; gap:0.75rem; align-items:center; padding:0.5rem 0; }
    .toolbar mat-form-field { flex:1; }
    .site { display:flex; align-items:center; gap:0.75rem; padding:0.6rem 0.25rem; border-bottom:1px solid #edf2f7; }
    .site.inactive .site__info, .site.inactive .site__icon { opacity:0.6; }
    .site__icon { color:#C02F86; }
    .site__info { flex:1; min-width:0; }
    .sub { color:#718096; font-size:0.8rem; }
    .badge { margin-left:0.5rem; padding:0.1rem 0.5rem; border-radius:9999px; background:#fed7d7; color:#c53030; font-size:0.72rem; font-weight:600; }
    .empty { text-align:center; padding:1.5rem; color:#a0aec0; }
  `],
})
export class SiteManagerDialogComponent implements OnInit {
  private ref = inject(MatDialogRef<SiteManagerDialogComponent, number | null>);
  private svc = inject(SitesService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);

  sites = signal<Site[]>([]);
  search = signal('');
  loading = signal(false);
  private createdId: number | null = null;

  filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    return term
      ? this.sites().filter(s => `${s.name} ${s.address ?? ''}`.toLowerCase().includes(term))
      : this.sites();
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.list().subscribe({
      next: res => { this.sites.set(res.data); this.loading.set(false); },
      error: err => {
        this.loading.set(false);
        this.snack.open(err.error?.message ?? 'No fue posible cargar las sedes', 'OK', { duration: 5000 });
      },
    });
  }

  usage(site: Site): string {
    return `${site.warehouses_count ?? 0} almacén(es) · ${site.assets_count ?? 0} activo(s) · ${site.places_count ?? 0} sitio(s)`;
  }

  openForm(site?: Site): void {
    this.dialog.open(SiteFormDialogComponent, { data: site ?? null, width: '480px' })
      .afterClosed().subscribe((saved: Site | null) => {
        if (!saved) return;
        if (!site) this.createdId = saved.id;
        this.snack.open(site ? 'Sede actualizada' : 'Sede creada', 'OK', { duration: 3000 });
        this.load();
      });
  }

  remove(site: Site): void {
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: 'Eliminar sede', message: `¿Eliminar la sede "${site.name}"?`, confirmColor: 'warn', confirmText: 'Eliminar' },
      width: '420px',
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.svc.delete(site.id).subscribe({
        next: () => {
          if (this.createdId === site.id) this.createdId = null;
          this.snack.open('Sede eliminada', 'OK', { duration: 3000 });
          this.load();
        },
        error: err => this.snack.open(err.error?.message ?? 'No fue posible eliminar la sede', 'OK', { duration: 7000 }),
      });
    });
  }

  close(): void {
    this.ref.close(this.createdId);
  }
}
