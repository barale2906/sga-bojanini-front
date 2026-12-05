import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../core/services/auth.service';
import { PermissionDirective } from './permission.directive';

@Component({
  standalone: true,
  imports: [PermissionDirective],
  template: `<button *sgaPermission="['sedes.crear', 'sedes.editar']">Sedes</button>`,
})
class HostComponent {}

describe('sgaPermission', () => {
  it('aparece y desaparece cuando los permisos cambian con la pantalla abierta', async () => {
    const granted = signal<string[]>([]);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { hasAnyPermission: (p: string[]) => p.some(x => granted().includes(x)) } }],
    });
    const fixture = TestBed.createComponent(HostComponent);
    const button = () => (fixture.nativeElement as HTMLElement).querySelector('button');
    fixture.autoDetectChanges();
    await fixture.whenStable();
    expect(button()).toBeNull();

    granted.set(['sedes.editar']);
    await fixture.whenStable();
    expect(button()?.textContent).toContain('Sedes');

    granted.set([]);
    await fixture.whenStable();
    expect(button()).toBeNull();
  });
});
