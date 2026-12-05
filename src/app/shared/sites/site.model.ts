/** Sedes de la institución: cada almacén y cada activo pertenece a una. */

export interface SiteRef {
  id: number;
  name: string;
}

export interface SitePlace {
  id: number;
  site_id: number;
  name: string;
  is_active: boolean;
  assets_count?: number;
}

export interface Site {
  id: number;
  name: string;
  address: string | null;
  is_active: boolean;
  warehouses_count?: number;
  assets_count?: number;
  places_count?: number;
  /** Sitios dentro de la sede donde se ubican los activos. */
  places?: SitePlace[];
}

export interface SitePayload {
  name: string;
  address?: string | null;
  is_active?: boolean;
}

/** Permisos con los que se puede abrir la gestión de sedes. */
export const MANAGE_SITE_PERMISSIONS = ['sedes.crear', 'sedes.editar', 'sedes.eliminar'];

/**
 * Sedes que se pueden elegir: las activas y, aunque esté inactiva, la que el
 * registro ya tiene.
 */
export function selectableSites(sites: Site[], currentId: number | null): Site[] {
  return sites.filter(s => s.is_active || s.id === currentId);
}
