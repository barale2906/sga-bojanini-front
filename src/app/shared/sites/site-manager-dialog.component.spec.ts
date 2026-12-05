import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SiteManagerDialogComponent } from './site-manager-dialog.component';
import { Site, selectableSites } from './site.model';

const BASE = `${environment.apiUrl}/sites`;
const ok = (data: unknown) => ({ success: true, message: 'OK', data });
const site = (id: number, name: string, extra: Partial<Site> = {}): Site => ({ id, name, address: null, is_active: true, ...extra });

function open(dialogResult: unknown = true) {
  const closed: unknown[] = [];
  const messages: string[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: MatDialogRef, useValue: { close: (value: unknown) => closed.push(value) } },
      { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(dialogResult) }) } },
      { provide: MatSnackBar, useValue: { open: (message: string) => messages.push(message) } },
    ],
  });
  const component = TestBed.runInInjectionContext(() => new SiteManagerDialogComponent());
  const http = TestBed.inject(HttpTestingController);
  component.ngOnInit();
  http.expectOne(BASE).flush(ok([site(1, 'Clínica', { address: 'Cra. 11 #94a-34' }), site(2, 'Anexo')]));
  return { component, http, closed, messages };
}

describe('SiteManagerDialogComponent', () => {
  it('busca por nombre o dirección', () => {
    const { component } = open();

    component.search.set('94a');

    expect(component.filtered().map(s => s.id)).toEqual([1]);
  });

  it('al cerrar devuelve la sede recién creada', () => {
    const { component, http, closed } = open(site(3, 'Norte'));

    component.openForm();
    http.expectOne(BASE).flush(ok([]));
    component.close();

    expect(closed).toEqual([3]);
    http.verify();
  });

  it('si la sede tiene registros, muestra el motivo del servidor', () => {
    const { component, http, messages } = open();

    component.remove(site(1, 'Clínica'));
    http.expectOne(`${BASE}/1`).flush(
      { success: false, message: 'No se puede eliminar la sede porque tiene 2 almacén(es).' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(messages).toEqual(['No se puede eliminar la sede porque tiene 2 almacén(es).']);
    expect(component.sites().length).toBe(2);
    http.verify();
  });
});

describe('selectableSites', () => {
  it('ofrece las activas y conserva la inactiva que ya tiene el registro', () => {
    const sites = [site(1, 'A'), site(2, 'B', { is_active: false }), site(3, 'C', { is_active: false })];

    expect(selectableSites(sites, 2).map(s => s.id)).toEqual([1, 2]);
  });
});
