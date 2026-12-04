import { Component, computed, input } from '@angular/core';
import { SgaNotification } from '../../core/services/notification.service';
import { notificationDetail } from './notification-detail';

/** Lista desplegable con los elementos que agrupa una notificación. */
@Component({
  selector: 'app-notification-detail',
  standalone: true,
  template: `
    @if (sections().length > 0) {
      <details>
        <summary>Ver detalle</summary>
        @for (section of sections(); track $index) {
          @if (section.title) {
            <h4>{{ section.title }}</h4>
          }
          <ul>
            @for (line of section.lines; track $index) {
              <li>{{ line }}</li>
            }
          </ul>
        }
      </details>
    }
  `,
  styles: [`
    details { margin-bottom: 0.5rem; font-size: 0.875rem; color: #4a5568; }
    summary { cursor: pointer; font-weight: 600; color: #2d3748; }
    h4 { margin: 0.5rem 0 0; font-size: 0.8rem; color: #2d3748; }
    ul { margin: 0.25rem 0 0; padding-left: 1.25rem; max-height: 20rem; overflow-y: auto; }
    li { margin-bottom: 0.25rem; }
  `],
})
export class NotificationDetailComponent {
  notification = input.required<SgaNotification>();
  sections = computed(() => notificationDetail(this.notification()));
}
