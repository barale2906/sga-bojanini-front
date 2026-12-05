import { describe, it, expect } from 'vitest';
import { ageLabel, documentTypeLabel } from './pending-labels';

describe('etiquetas de pendientes de firma', () => {
  it('dice la antigüedad y el nivel de alerta en palabras', () => {
    expect(ageLabel({ days_pending: 0, alert_level: null })).toBe('Hoy');
    expect(ageLabel({ days_pending: 1, alert_level: null })).toBe('1 día');
    expect(ageLabel({ days_pending: 22, alert_level: 'warning' })).toBe('22 días · Por vencer');
    expect(ageLabel({ days_pending: 31, alert_level: 'overdue' })).toBe('31 días · Vencido');
  });

  it('traduce el tipo y deja pasar los desconocidos', () => {
    expect(documentTypeLabel('exit')).toBe('Salida');
    expect(documentTypeLabel('otro')).toBe('otro');
  });
});
