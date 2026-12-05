import { MovementDocument } from '../inventory/inventory.service';

const TYPE_LABELS: Record<string, string> = {
  exit: 'Salida',
  transfer: 'Traslado',
  adjustment: 'Ajuste',
  return: 'Devolución',
  expiration_write_off: 'Baja por vencimiento',
  loss: 'Baja de inventario',
};

export const documentTypeLabel = (type: string): string => TYPE_LABELS[type] ?? type;

/** Antigüedad en palabras: el estado nunca depende solo del color. */
export function ageLabel(doc: Pick<MovementDocument, 'days_pending' | 'alert_level'>): string {
  const days = doc.days_pending ?? 0;
  const age = days === 0 ? 'Hoy' : days === 1 ? '1 día' : `${days} días`;

  if (doc.alert_level === 'overdue') return `${age} · Vencido`;
  if (doc.alert_level === 'warning') return `${age} · Por vencer`;
  return age;
}
