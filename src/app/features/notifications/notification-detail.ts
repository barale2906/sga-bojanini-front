import { SgaNotification } from '../../core/services/notification.service';

export interface NotificationDetailSection {
  title: string | null;
  lines: string[];
}

interface ExpiringBatch {
  product_name: string;
  batch_number: string;
  expiry_date: string;
  days_until_expiry: number;
  quantity: number;
  warehouses: string;
}

interface LowStockProduct {
  product_name: string;
  product_code: string;
  current_stock: number;
  reorder_point: number;
  warehouse_name: string;
}

interface PendingDocument {
  document_number: string;
  type_label: string;
  warehouse_name: string;
  days_pending: number;
  created_by: string | null;
  receiver_name: string | null;
}

interface SensorTrend {
  sensor_code: string;
  direction: string;
  confidence: string;
}

/** Máximo de líneas por lista que el backend guarda en los resúmenes de texto. */
const STORED_TEXT_LINES = 20;
const FULL_LIST_NOTE = 'La lista completa llega en el correo.';

/** Listas de texto que trae cada resumen, con el título de su sección. */
const TEXT_LISTS: Record<string, { key: string; title: string | null; capped?: boolean }[]> = {
  reorder_suggestions: [{ key: 'items', title: null, capped: true }],
  asset_maintenance_alert: [
    { key: 'overdue', title: 'Vencidos', capped: true },
    { key: 'upcoming', title: 'Próximos', capped: true },
  ],
  asset_expiration_alert: [
    { key: 'warranties', title: 'Garantías' },
    { key: 'certificates', title: 'Certificados de calibración' },
  ],
  sensor_calibration_alert: [
    { key: 'expired', title: 'Vencidos' },
    { key: 'expiring', title: 'Por vencer' },
  ],
};

/** Listas de objetos de las alertas consolidadas: cómo se lee cada ítem. */
const ITEM_LINES: Record<string, (item: never) => string> = {
  batch_expiring_soon: (b: ExpiringBatch) => {
    const when = b.days_until_expiry === 0 ? 'hoy' : `en ${b.days_until_expiry} día(s)`;
    return `${b.product_name} — lote ${b.batch_number}, vence el ${toDisplayDate(b.expiry_date)} (${when}). `
      + `Quedan ${b.quantity} unidades en ${b.warehouses}.`;
  },
  stock_below_reorder: (p: LowStockProduct) => {
    const code = p.product_code ? ` (${p.product_code})` : '';
    return `${p.product_name}${code}: stock ${p.current_stock}, reorden ${p.reorder_point} — ${p.warehouse_name}.`;
  },
  pending_signatures: (d: PendingDocument) => {
    const receiver = d.receiver_name ? `, recibe ${d.receiver_name}` : '';
    return `${d.document_number} (${d.type_label}) — ${d.warehouse_name}: ${d.days_pending} días sin firmar. `
      + `Registró ${d.created_by ?? 'usuario desconocido'}${receiver}.`;
  },
  condition_trend_alert: (t: SensorTrend) =>
    `Sensor ${t.sensor_code}: tendencia ${t.direction} (confianza: ${t.confidence}).`,
};

/**
 * Detalle de una notificación que agrupa varios elementos. Devuelve una lista
 * vacía si no tiene (incluidas las creadas antes de consolidar las alertas).
 */
export function notificationDetail(notification: SgaNotification): NotificationDetailSection[] {
  const data = notification.data ?? {};
  const itemLine = ITEM_LINES[notification.type];

  if (itemLine) {
    const items = asList(data['items']);
    if (items.length === 0) return [];

    const lines = items.map((item) => itemLine(item as never));
    const hidden = Number(data['total'] ?? items.length) - items.length;
    if (hidden > 0) lines.push(`… y ${hidden} más. ${FULL_LIST_NOTE}`);

    return [{ title: null, lines }];
  }

  return (TEXT_LISTS[notification.type] ?? []).flatMap(({ key, title, capped }) => {
    const lines = asList(data[key]).map(String);
    if (lines.length === 0) return [];
    if (capped && lines.length >= STORED_TEXT_LINES) lines.push(FULL_LIST_NOTE);

    return [{ title, lines }];
  });
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** `AAAA-MM-DD` → `DD/MM/AAAA`, sin pasar por `Date` para no correr el día. */
function toDisplayDate(value: string): string {
  return value.split('-').reverse().join('/');
}
