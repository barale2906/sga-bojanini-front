import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { describe, it, expect } from 'vitest';
import { PatientProcedureRecordFormDialogComponent } from './patient-procedure-record-form-dialog.component';
import { environment } from '../../../../environments/environment';

const BASE = environment.apiUrl;

/** El API no devuelve las notas del registro. */
const RECORD = {
  id: 7,
  medical_service_id: 10,
  patient_external_id: 'P001',
  patient_document: '123',
  patient_first_name: 'Nombre',
  patient_last_name: 'Apellido',
  quantity: 1,
  unit_price: 1000,
  service_date: '2026-08-19',
  is_active: true,
};

function open() {
  TestBed.configureTestingModule({
    imports: [PatientProcedureRecordFormDialogComponent],
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideNoopAnimations(),
      provideNativeDateAdapter(),
      { provide: MAT_DIALOG_DATA, useValue: { record: RECORD } },
      { provide: MatDialogRef, useValue: { close: () => {} } },
    ],
  });
  const fixture = TestBed.createComponent(PatientProcedureRecordFormDialogComponent);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  http.expectOne(r => r.url.includes('/medical-services')).flush({
    success: true,
    message: '',
    data: [{ id: 5, name: 'Servicio', children: [{ id: 10, name: 'Procedimiento', children: [] }] }],
  });
  return { component: fixture.componentInstance, http };
}

describe('PatientProcedureRecordFormDialogComponent — notas al editar', () => {
  it('sin escribir notas no las envía, para no borrar las guardadas', () => {
    const { component, http } = open();

    component.save();

    const req = http.expectOne(`${BASE}/patient-procedure-records/7`);
    expect(req.request.method).toBe('PUT');
    expect('notes' in req.request.body).toBe(false);
  });

  it('envía las notas que se escriben', () => {
    const { component, http } = open();
    component.form.patchValue({ notes: 'Nueva observación' });

    component.save();

    const req = http.expectOne(`${BASE}/patient-procedure-records/7`);
    expect(req.request.body.notes).toBe('Nueva observación');
  });
});
