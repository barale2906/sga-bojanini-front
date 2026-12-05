import {
  Directive,
  Input,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

@Directive({
  selector: '[sgaPermission]',
  standalone: true,
})
export class PermissionDirective {
  private authService = inject(AuthService);
  private templateRef = inject<TemplateRef<unknown>>(TemplateRef);
  private viewContainer = inject(ViewContainerRef);
  private required = signal<string[]>([]);
  private created = false;

  @Input() set sgaPermission(permission: string | string[]) {
    const required = Array.isArray(permission) ? permission : [permission];
    this.required.set(required);
    this.render(this.authService.hasAnyPermission(required));
  }

  constructor() {
    // Se reevalúa si los permisos cambian con la pantalla ya abierta.
    effect(() => {
      const required = this.required();
      if (!required.length) return;
      const allowed = this.authService.hasAnyPermission(required);
      untracked(() => this.render(allowed));
    });
  }

  private render(allowed: boolean): void {
    if (allowed && !this.created) {
      this.viewContainer.createEmbeddedView(this.templateRef).markForCheck();
      this.created = true;
    } else if (!allowed && this.created) {
      this.viewContainer.clear();
      this.created = false;
    }
  }
}
