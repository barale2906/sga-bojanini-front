import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { SensorFormDialogComponent, SensorFormDialogData } from './sensor-form-dialog.component';
import { environment } from '../../../../environments/environment';

const BASE = environment.apiUrl;

const ZONE = {
  id: 10, warehouse_id: 1, name: 'Zona fría', code: 'ZF', type: 'cold' as const,
  temp_min: 2, temp_max: 8, humidity_min: null, humidity_max: null,
  description: null, is_active: true,
};

const SENSOR = {
  id: 5, zone_id: 10, code: 'IOT-NEVERA-01', name: 'Nevera',
  type: 'temperature' as const, unit: '°C', is_active: true,
};

function create(data: SensorFormDialogData) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: { close: () => undefined } },
    ],
  });
  const component = TestBed.runInInjectionContext(() => new SensorFormDialogComponent());
  component.ngOnInit();
  return { component, http: TestBed.inject(HttpTestingController) };
}

describe('SensorFormDialogComponent', () => {
  const warehouses = [{ id: 1, name: 'Bodega', site_id: 1, address: null, description: null, is_active: true }];

  it('al editar conserva el código del equipo (lo usan los dispositivos IoT)', () => {
    const { component, http } = create({ sensor: SENSOR, zones: [ZONE], warehouses });
    component.form.patchValue({ name: 'Nevera farmacia' });

    component.save();

    const req = http.expectOne(`${BASE}/sensors/5`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.code).toBe('IOT-NEVERA-01');
    expect(req.request.body.name).toBe('Nevera farmacia');
    http.verify();
  });

  it('al crear no envía código', () => {
    const { component, http } = create({ sensor: null, zones: [ZONE], warehouses });
    component.form.patchValue({ zone_id: 10, name: 'Nuevo' });

    component.save();

    const req = http.expectOne(`${BASE}/sensors`);
    expect(req.request.body.code).toBeUndefined();
    http.verify();
  });
});
