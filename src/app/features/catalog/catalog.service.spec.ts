import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { CatalogService } from './catalog.service';
import { environment } from '../../../environments/environment';

const API = environment.apiUrl;
const EMPTY = { success: true, message: '', data: [] };

describe('CatalogService: filtros de sí/no', () => {
  let svc: CatalogService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    svc = TestBed.inject(CatalogService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const paramsOf = (path: string) => {
    const req = http.expectOne(r => r.url === `${API}/${path}`);
    req.flush(EMPTY);
    return req.request.params;
  };

  it('getSuppliers() envía el estado como 1 o 0', () => {
    svc.getSuppliers({ is_active: 'true' }).subscribe();
    expect(paramsOf('suppliers').get('is_active')).toBe('1');

    svc.getSuppliers({ is_active: 'false' }).subscribe();
    expect(paramsOf('suppliers').get('is_active')).toBe('0');
  });

  it('getSuppliers() sin estado no envía el filtro', () => {
    svc.getSuppliers({ is_active: '', per_page: 200 }).subscribe();

    expect(paramsOf('suppliers').keys()).toEqual(['per_page']);
  });

  it('getUnits() envía estado y base como 1 o 0', () => {
    svc.getUnits({ is_active: 'true', is_base: 'false' }).subscribe();
    const params = paramsOf('units-of-measure');

    expect(params.get('is_active')).toBe('1');
    expect(params.get('is_base')).toBe('0');
  });
});
