import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { AuditPageComponent } from './audit/audit-page.component';
import { UserListComponent } from './auth/users/user-list.component';
import { CatalogPageComponent } from './catalog/catalog-page.component';
import { PurchasingPageComponent } from './purchasing/purchasing-page.component';

/**
 * Un desplegable de filtro cambia solo su control: la consulta que sale en ese
 * momento debe llevar lo recién elegido y no la selección anterior.
 */
function open<T extends { ngOnInit(): void }>(component: Type<T>) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: MatDialog, useValue: {} },
      { provide: MatSnackBar, useValue: { open: () => {} } },
      { provide: Router, useValue: {} },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
    ],
  });
  const page = TestBed.runInInjectionContext(() => new component());
  const http = TestBed.inject(HttpTestingController);
  page.ngOnInit();
  http.match(() => true);

  /** Parámetros de la única consulta a `path` que provocó `change`. */
  const query = (change: () => void, path: string) => {
    change();
    const requests = http.match(r => r.url.endsWith(path));
    expect(requests.length).toBe(1);
    return requests[0].request.params;
  };

  return { page, query };
}

describe('Filtros de los listados', () => {
  it('órdenes de compra: estado', () => {
    const { page, query } = open(PurchasingPageComponent);
    const { status } = page.filters.controls;

    expect(query(() => status.setValue('approved'), '/purchase-orders').get('status')).toBe('approved');
    expect(query(() => status.setValue(''), '/purchase-orders').get('status')).toBeNull();
  });

  it('auditoría: acción y tipo de elemento', () => {
    const { page, query } = open(AuditPageComponent);
    const { action, auditable_type } = page.filters.controls;

    expect(query(() => action.setValue('created'), '/audit-logs').get('action')).toBe('created');
    expect(query(() => auditable_type.setValue('Asset'), '/audit-logs').get('auditable_type')).toBe('Asset');
  });

  it('catálogo: categorías, productos y proveedores', () => {
    const { page, query } = open(CatalogPageComponent);
    const products = page.prodFilters.controls;

    expect(query(() => page.catFilters.controls.is_active.setValue('1'), '/categories').get('is_active')).toBe('1');
    expect(query(() => products.category_id.setValue('3'), '/generic-products').get('category_id')).toBe('3');
    expect(query(() => products.product_type.setValue('kit'), '/generic-products').get('product_type')).toBe('kit');
    expect(query(() => products.is_active.setValue('1'), '/generic-products').get('is_active')).toBe('1');
    expect(query(() => page.suppFilters.controls.is_active.setValue('true'), '/suppliers').get('is_active')).toBe('1');
  });

  it('usuarios: estado', () => {
    const { page, query } = open(UserListComponent);

    expect(query(() => page.filters.controls.is_active.setValue('1'), '/users').get('is_active')).toBe('1');
  });
});
