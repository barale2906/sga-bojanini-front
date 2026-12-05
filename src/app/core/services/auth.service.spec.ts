import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { AuthService } from './auth.service';

const BASE = environment.apiUrl;
const user = (permissions: string[]) => ({ id: 1, name: 'Ana', email: 'ana@example.com', roles: [], permissions });

describe('AuthService al recargar la página', () => {
  afterEach(() => localStorage.clear());

  it('vuelve a pedir los permisos al servidor, con el interceptor puesto', async () => {
    localStorage.setItem('sga_token', 'token');
    localStorage.setItem('sga_user', JSON.stringify(user(['almacenes.ver'])));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
        { provide: MatDialog, useValue: { closeAll: () => {} } },
        { provide: MatSnackBar, useValue: { open: () => {} } },
      ],
    });

    const auth = TestBed.inject(AuthService);
    await Promise.resolve();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${BASE}/auth/me`).flush({ success: true, message: 'OK', data: user(['almacenes.ver', 'sedes.crear']) });

    expect(auth.hasPermission('sedes.crear')).toBe(true);
    auth.clearSession();
  });
});
