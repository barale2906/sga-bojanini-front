import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';
import { WarehouseDetailFormComponent } from './warehouse-detail-form.component';
import { WarehousePageComponent } from './warehouse-page.component';

const BASE = environment.apiUrl;
const ok = (data: unknown) => ({ success: true, message: 'OK', data });

function configure(permissions: string[]) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: { hasAnyPermission: (p: string[]) => p.some(x => permissions.includes(x)) } },
    ],
  });
  return TestBed.inject(HttpTestingController);
}

const text = (element: HTMLElement) => element.textContent?.replace(/\s+/g, ' ') ?? '';

describe('Acceso a la gestión de sedes desde almacenes', () => {
  it('el formulario muestra el botón junto al campo Sede', async () => {
    const http = configure(['sedes.crear']);
    const fixture = TestBed.createComponent(WarehouseDetailFormComponent);
    fixture.componentRef.setInput('warehouseId', null);
    fixture.autoDetectChanges();
    http.expectOne(`${BASE}/sites`).flush(ok([]));
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('[aria-label="Gestionar sedes"]')).not.toBeNull();
  });

  it('el listado ofrece el botón «Sedes» y distingue un filtro sin resultados', async () => {
    const http = configure(['sedes.editar']);
    const fixture = TestBed.createComponent(WarehousePageComponent);
    const page = fixture.nativeElement as HTMLElement;
    fixture.autoDetectChanges();
    http.expectOne(`${BASE}/sites`).flush(ok([{ id: 2, name: 'Norte', address: null, is_active: true }]));
    http.expectOne(`${BASE}/warehouses`).flush(ok([]));
    await fixture.whenStable();

    expect(text(page)).toContain('edit_location_alt Sedes');
    expect(text(page)).toContain('Sin almacenes registrados');

    // Como lo hace el desplegable: cambia solo ese control.
    fixture.componentInstance.whFilters.controls.site_id.setValue(2);
    http.expectOne(`${BASE}/warehouses?site_id=2`).flush(ok([]));
    await fixture.whenStable();

    expect(text(page)).toContain('Ningún almacén coincide con los filtros');
  });

  it('cada filtro consulta con lo que se acaba de elegir', async () => {
    const http = configure(['almacenes.ver']);
    const fixture = TestBed.createComponent(WarehousePageComponent);
    const { controls } = fixture.componentInstance.whFilters;
    fixture.autoDetectChanges();
    http.expectOne(`${BASE}/sites`).flush(ok([]));
    http.expectOne(`${BASE}/warehouses`).flush(ok([]));

    controls.site_id.setValue(2);
    http.expectOne(`${BASE}/warehouses?site_id=2`).flush(ok([]));
    controls.site_id.setValue(3);
    http.expectOne(`${BASE}/warehouses?site_id=3`).flush(ok([]));
    controls.is_active.setValue('false');
    http.expectOne(`${BASE}/warehouses?site_id=3&is_active=false`).flush(ok([]));
    controls.site_id.setValue(null);
    http.expectOne(`${BASE}/warehouses?is_active=false`).flush(ok([]));
    http.verify();
  });

  it('sin permisos de sedes no ofrece la gestión', async () => {
    const http = configure(['almacenes.ver']);
    const fixture = TestBed.createComponent(WarehousePageComponent);
    fixture.autoDetectChanges();
    http.expectOne(`${BASE}/sites`).flush(ok([]));
    http.expectOne(`${BASE}/warehouses`).flush(ok([]));
    await fixture.whenStable();

    expect(text(fixture.nativeElement as HTMLElement)).not.toContain('edit_location_alt');
  });
});
