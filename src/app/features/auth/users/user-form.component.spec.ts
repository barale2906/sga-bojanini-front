import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { describe, it, expect } from 'vitest';
import { UserFormComponent } from './user-form.component';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../environments/environment';

const BASE = environment.apiUrl;

describe('UserFormComponent — asignación de recursos', () => {
  it('asigna los equipos solo después de los almacenes, que los reemplazan', () => {
    TestBed.configureTestingModule({
      imports: [UserFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        { provide: AuthService, useValue: { hasPermission: () => true } },
      ],
    });
    const component = TestBed.createComponent(UserFormComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    component.step1.patchValue({ name: 'Nombre', email: 'a@example.test', password: 'Temporal123' });
    component.step2.patchValue({ warehouse_ids: [1], sensor_ids: [3] });

    component.onSubmit();
    http.expectOne(`${BASE}/users`).flush({ success: true, data: { id: 9 } });

    http.expectNone(`${BASE}/users/9/sensors`);
    http.expectOne(`${BASE}/users/9/warehouses`).flush({ success: true, data: {} });
    const sensors = http.expectOne(`${BASE}/users/9/sensors`);
    expect(sensors.request.body).toEqual({ sensor_ids: [3] });
  });

  it('al editar no envía una lista de roles vacía, que el servidor ignoraría', () => {
    TestBed.configureTestingModule({
      imports: [UserFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideNoopAnimations(),
        { provide: AuthService, useValue: { hasPermission: () => false } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '9' }) } } },
      ],
    });
    const component = TestBed.createComponent(UserFormComponent).componentInstance;
    const http = TestBed.inject(HttpTestingController);
    component.ngOnInit();
    http.expectOne(`${BASE}/users/9`).flush({
      success: true,
      data: { id: 9, name: 'Nombre', email: 'a@example.test', is_active: true, roles: [{ id: 2, name: 'compras' }] },
    });
    component.step1.patchValue({ role_ids: [] });

    component.onSubmit();

    http.expectNone(r => r.method === 'PUT');
    expect(component.validationErrors()[0]).toContain('al menos un rol');
  });
});
