import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { SgaNotification } from '../../core/services/notification.service';
import { notificationDetail } from './notification-detail';
import { NotificationDetailComponent } from './notification-detail.component';

function notification(type: string, data: Record<string, unknown>): SgaNotification {
  return {
    id: '1', type, title: 't', message: 'm', severity: 'warning',
    read_at: null, created_at: '2026-12-04 06:00:00', data,
  };
}

const batch = {
  product_name: 'Gasa', batch_number: 'L-1', expiry_date: '2026-12-09',
  days_until_expiry: 5, quantity: 10, warehouses: 'Principal',
};

describe('notificationDetail', () => {
  it('lista los movimientos sin firmar con su antigüedad', () => {
    const [section] = notificationDetail(notification('pending_signatures', {
      total: 1,
      items: [{ document_number: 'SAL-000010', type_label: 'Salida', warehouse_name: 'Principal', days_pending: 31, created_by: 'Ana', receiver_name: 'Luis' }],
    }));

    expect(section.lines).toEqual(['SAL-000010 (Salida) — Principal: 31 días sin firmar. Registró Ana, recibe Luis.']);
  });

  it('lista cada lote por vencer con fecha y almacén', () => {
    const [section] = notificationDetail(notification('batch_expiring_soon', { total: 2, items: [batch, { ...batch, batch_number: 'L-2', days_until_expiry: 0 }] }));

    expect(section.lines).toEqual([
      'Gasa — lote L-1, vence el 09/12/2026 (en 5 día(s)). Quedan 10 unidades en Principal.',
      'Gasa — lote L-2, vence el 09/12/2026 (hoy). Quedan 10 unidades en Principal.',
    ]);
  });

  it('indica cuántos ítems quedaron solo en el correo', () => {
    const [section] = notificationDetail(notification('batch_expiring_soon', { total: 130, items: [batch] }));

    expect(section.lines.at(-1)).toBe('… y 129 más. La lista completa llega en el correo.');
  });

  it('lista productos bajo reorden y tendencias de sensores', () => {
    const stock = notificationDetail(notification('stock_below_reorder', {
      items: [{ product_name: 'Aguja', product_code: '', current_stock: 3, reorder_point: 10, warehouse_name: 'Principal' }],
    }));
    const trend = notificationDetail(notification('condition_trend_alert', {
      items: [{ sensor_code: 'TEMP-1', direction: 'ascendente', confidence: 'high' }],
    }));

    expect(stock[0].lines).toEqual(['Aguja: stock 3, reorden 10 — Principal.']);
    expect(trend[0].lines).toEqual(['Sensor TEMP-1: tendencia ascendente (confianza: high).']);
  });

  it('separa por secciones los resúmenes de texto y omite las vacías', () => {
    const sections = notificationDetail(notification('asset_maintenance_alert', { overdue: [], upcoming: ['Equipo A'] }));

    expect(sections).toEqual([{ title: 'Próximos', lines: ['Equipo A'] }]);
  });

  it('avisa cuando una lista de texto llega recortada', () => {
    const items = Array.from({ length: 20 }, (_, i) => `Producto ${i}`);

    const [section] = notificationDetail(notification('reorder_suggestions', { items }));

    expect(section.lines).toHaveLength(21);
  });

  it('no hay detalle en notificaciones sin listas', () => {
    expect(notificationDetail(notification('stock_below_reorder', {}))).toEqual([]);
    expect(notificationDetail(notification('report_ready', { export_id: 1 }))).toEqual([]);
  });

  it('el componente pinta el desplegable solo si hay detalle', () => {
    const fixture = TestBed.createComponent(NotificationDetailComponent);
    fixture.componentRef.setInput('notification', notification('batch_expiring_soon', { items: [batch] }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('li')).toHaveLength(1);

    fixture.componentRef.setInput('notification', notification('report_ready', {}));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('details')).toBeNull();
  });
});
