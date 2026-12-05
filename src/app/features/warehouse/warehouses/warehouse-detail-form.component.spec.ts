import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { SimpleChange } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { WarehouseDetailFormComponent } from './warehouse-detail-form.component';
import { environment } from '../../../../environments/environment';

const BASE = environment.apiUrl;

const messages: string[] = [];

function open(warehouseId: number | null) {
  messages.length = 0;
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(true) }) } },
      { provide: MatSnackBar, useValue: { open: (message: string) => messages.push(message) } },
    ],
  });
  const component = TestBed.runInInjectionContext(() => new WarehouseDetailFormComponent());
  component.warehouseId = warehouseId;
  component.ngOnChanges({ warehouseId: new SimpleChange(undefined, warehouseId, true) });
  return { component, http: TestBed.inject(HttpTestingController) };
}

const ok = (data: unknown) => ({ success: true, message: 'OK', data });
const site = (id: number, active = true) => ({ id, name: `Sede ${id}`, address: null, is_active: active });

describe('WarehouseDetailFormComponent', () => {
  it('al editar conserva los códigos del almacén, las zonas y las ubicaciones', () => {
    const { component, http } = open(1);
    http.expectOne(`${BASE}/warehouses/1`).flush(ok({ id: 1, code: 'BC', name: 'Bodega', site_id: 2, is_active: true }));
    http.expectOne(`${BASE}/sites`).flush(ok([site(1), site(2)]));
    http.expectOne(`${BASE}/warehouses/1/zones`).flush(ok([
      { id: 10, warehouse_id: 1, code: 'ZF', name: 'Zona fría', type: 'cold' },
    ]));
    http.expectOne(`${BASE}/warehouses/1/locations`).flush(ok([
      { id: 100, zone_id: 10, code: 'A1', name: 'Estante' },
    ]));
    http.expectOne(`${BASE}/warehouses/1/capacity`).flush(ok(null));
    component.form.patchValue({ name: 'Bodega principal' });
    component.addZone();
    component.zonesArray.at(1).patchValue({ name: 'Nueva' });

    component.save();

    const body = http.expectOne(`${BASE}/warehouses/1`).request.body;
    expect(body.code).toBe('BC');
    expect(body.site_id).toBe(2);
    expect(body.zones[0].code).toBe('ZF');
    expect(body.zones[0].locations[0].code).toBe('A1');
    expect(body.zones[1].code).toBeUndefined();
    http.verify();
  });

  it('si no se puede eliminar una zona, muestra el motivo del servidor', () => {
    const { component, http } = open(null);
    http.expectOne(`${BASE}/sites`).flush(ok([]));
    component.addZone();
    component.zonesArray.at(0).patchValue({ _existingId: 10, name: 'Zona fría' });

    component.removeZone(0);
    http.expectOne(`${BASE}/zones/10`).flush(
      { success: false, message: 'La zona tiene existencias.' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(messages).toEqual(['La zona tiene existencias.']);
    expect(component.zonesArray.length).toBe(1);
    http.verify();
  });

  it('al crear no envía códigos', () => {
    const { component, http } = open(null);
    http.expectOne(`${BASE}/sites`).flush(ok([site(1)]));
    component.form.patchValue({ name: 'Anexo' });

    component.save();

    const body = http.expectOne(`${BASE}/warehouses`).request.body;
    expect(body.code).toBeUndefined();
    expect(body.site_id).toBe(1);
    http.verify();
  });

  it('con varias sedes exige elegir una y deja elegida la recién creada', () => {
    const { component, http } = open(null);
    http.expectOne(`${BASE}/sites`).flush(ok([site(1), site(2), site(3, false)]));
    component.form.patchValue({ name: 'Anexo' });

    expect(component.siteOptions().map(s => s.id)).toEqual([1, 2]);
    component.save();
    http.expectNone(`${BASE}/warehouses`);

    component.loadSites(4);
    http.expectOne(`${BASE}/sites`).flush(ok([site(1), site(2), site(4)]));

    expect(component.form.value.site_id).toBe(4);
    http.verify();
  });
});
