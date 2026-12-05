import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginatedResponse } from '../../core/models/api-response.model';

export interface VariantWithGeneric {
  id: number;
  lab_brand: string | null;
  generic: { id: number; barcode: string; name: string; category_id?: number; category?: { id: number; name: string } } | null;
}

export interface Batch {
  id: number; product_variant_id: number; lot_number: string;
  expiration_date: string | null; manufacturing_date: string | null;
  quantity_received: number; quantity_available: number;
  status: 'active' | 'expired' | 'depleted';
  notes: string | null; received_at: string; days_until_expiry: number | null;
  variant?: VariantWithGeneric | null;
  accessible_quantity?: number | null;
  warehouses?: { id: number; code: string; name: string; quantity: number }[] | null;
}

/** Detalle de lote con ubicaciones físicas (respuesta de /generic-products/{id}/batches y /batches/{id}) */
export interface BatchDetail {
  id: number;
  product_variant_id: number;
  lot_number: string;
  expiration_date: string | null;
  manufacturing_date: string | null;
  quantity_received: number;
  /** Con filtro `warehouse_id`: saldo del lote en ESE almacén. Sin filtro: total del lote. */
  quantity_available: number;
  /** Total del lote en todos los almacenes. */
  total_quantity_available?: number;
  status: 'active' | 'expired' | 'depleted';
  days_until_expiry: number | null;
  /** Con filtro `warehouse_id`: apartado por movimientos pendientes de firma. */
  quantity_reserved?: number | null;
  /** Con filtro `warehouse_id`: lo que se puede tomar (saldo menos apartado). */
  quantity_free?: number | null;
  /** Comentario registrado al dar entrada al lote */
  notes?: string | null;
  received_at: string;
  variant?: VariantWithGeneric | null;
  locations: BatchLocation[];
}

export interface BatchLocation {
  location_id: number;
  location_name: string;
  location_code: string;
  quantity: number;
  zone: { zone_id: number; zone_name: string; zone_code: string; warehouse_id: number; warehouse_name: string | null; warehouse_code: string | null } | null;
}

/** Saldo (solo lectura) de un lote en otro almacén, próximo a vencer. */
export interface OtherWarehouseExpiringBatch {
  batch_id: number;
  lot_number: string;
  expiration_date: string;
  days_until_expiry: number;
  lab_brand: string | null;
  warehouse: { id: number; code: string; name: string };
  quantity: number;
}

/** Respuesta de GET /stock/summary */
export interface StockSummary {
  generic_product_id: number;
  warehouse_id:       number;
  total_quantity:     number;
  reserved_quantity:  number;
  available_quantity: number;
  /** Unidades de lotes vencidos (no incluidas en available_quantity), gestionables vía devolución, ajuste o baja. */
  expired_quantity:   number;
  last_movement_at:   string | null;
}

export interface StockItem {
  variant: VariantWithGeneric | null;
  warehouse: { id: number; name: string; code: string } | null;
  total_quantity: number; reserved_quantity: number; available_quantity: number;
  last_movement_at: string | null;
  last_note?: string | null;
}

export interface CostCenter {
  id: number;
  code: string;
  name: string;
  type: 'internal' | 'external';
  type_label: string;
  is_external: boolean;
  description: string | null;
  is_active: boolean;
}

export interface MedicalService {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
}

export interface MovementSignatureRecord {
  id?: number;
  role: 'delivered_by' | 'received_by';
  /** pad = dibujada en el momento · stored = firma registrada (sesión) · pin = firma registrada validada con PIN */
  method?: 'pad' | 'stored' | 'pin';
  signer_name: string;
  signer_document: string;
  signed_at: string;
  signature_data?: string;
}

export type DocumentStatus = 'pending_signature' | 'confirmed' | 'cancelled';

export interface ReceiverOption {
  id: number;
  name: string;
}

export interface SignDeliveryPayload {
  receiver_user_id: number;
  /** Omitido → firma registrada del usuario autenticado. */
  delivered_by?: PadSignerPayload;
}

export interface PendingSummary {
  total: number;
  warning: number;
  overdue: number;
  assigned_to_me: number;
  warning_days: number;
  overdue_days: number;
}

export interface PendingFilters {
  warehouse_id?: number;
  level?: 'warning' | 'overdue';
  per_page?: number;
  page?: number;
}

/**
 * Documento de movimiento — agrupa una o varias líneas de producto bajo un único comprobante.
 * Respuesta de POST /movements/exit|entry|transfer y GET /movement-documents/{id}.
 */
export interface MovementDocument {
  id: number;
  document_number: string;
  document_type: string;
  status: DocumentStatus;
  days_pending?: number | null;
  alert_level?: 'warning' | 'overdue' | null;
  assigned_receiver_id?: number | null;
  assigned_receiver_name?: string | null;
  delivery_signed?: boolean | null;
  cancelled_at?: string | null;
  cancelled_by_name?: string | null;
  cancel_reason?: string | null;
  warehouse_id: number;
  warehouse_name: string | null;
  warehouse_to_id: number | null;
  warehouse_to_name: string | null;
  cost_center_id: number | null;
  cost_center?: { id: number; code: string; name: string; type: string } | null;
  service_id: number | null;
  medical_service?: { id: number; code: string; name: string } | null;
  patient_document: string | null;
  patient_external_id: string | null;
  invoice_number: string | null;
  entry_temperature: number | null;
  reason: string | null;
  movement_date: string | null;
  user_id: number;
  user_name: string;
  created_at: string;
  signatures?: MovementSignatureRecord[];
  movements?: Movement[];
}

export interface PadSignerPayload {
  name:      string;
  document:  string;
  signature: string;
}

/**
 * - `delivered_by` omitido → el backend usa la firma registrada del usuario autenticado.
 * - `received_by` con `pin` → firma registrada del dueño del PIN; si no, firma en pad.
 */
export interface ConfirmMovementPayload {
  delivered_by?: PadSignerPayload;
  received_by:   PadSignerPayload | { pin: string };
}

export interface UserSearchResult {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
  roles: string[];
}

export interface Movement {
  id: number;
  movement_document_id?: number | null;
  product_variant_id: number;
  warehouse_id: number;
  warehouse_to_id?: number | null;
  warehouse_to_name?: string | null;
  batch_id: number | null;
  location_from_id?: number | null;
  location_to_id?: number | null;
  movement_type: string;
  quantity: number;
  reason: string | null;
  notes?: string | null;
  movement_date?: string | null;
  user_id: number;
  created_at: string;
  /** Nombre del genérico — presente en GET /movements/{id} (carga variant.genericProduct). Puede ser null en el listado. */
  product_name?: string | null;
  /** Marca/laboratorio de la variante — nuevo campo en el modelo genérico+variante. */
  variant_lab_brand?: string | null;
  batch_lot_number: string | null;
  batch_expiration_date: string | null;
  user_name: string;
  status?: DocumentStatus;
  signatures?: MovementSignatureRecord[] | null;
  cost_center_id?: number | null;
  service_id?: number | null;
  patient_document?: string | null;
  patient_external_id?: string | null;
  seller?: string | null;
  referrer?: string | null;
  cost_center?: { id: number; code: string; name: string; type: string };
  medical_service?: { id: number; code: string; name: string };
  product?: { id: number; barcode: string; name: string };
  category_id?: number | null;
  category_name?: string | null;
  warehouse?: { id: number; name: string };
}

export interface MovementReportRow {
  date: string;
  type: string;
  product: string;
  warehouse: string;
  quantity: number;
  user: string;
}

export interface MovementReport {
  generated: string;
  date_from: string;
  date_to: string;
  headers: string[];
  rows: MovementReportRow[];
}

/** Resultado de POST /movements/initial-entries/import */
export interface InitialEntriesImportResult {
  total: number;
  success: number;
  failed: number;
  errors: { row: number; errors: Record<string, string[]> }[];
}

/**
 * En los selectores de lote lo "disponible" es lo libre: lo apartado por
 * movimientos pendientes de firma no se puede volver a tomar.
 */
function withFreeQuantity(batch: BatchDetail): BatchDetail {
  return batch.quantity_free == null ? batch : { ...batch, quantity_available: batch.quantity_free };
}

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  // Batches
  getBatches(f: { product_variant_id?: number; generic_product_id?: number; category_id?: number; status?: string; warehouse_id?: number; cost_center_id?: number; notes?: string; per_page?: number; page?: number } = {}): Observable<PaginatedResponse<Batch>> {
    let p = new HttpParams();
    if (f.product_variant_id)  p = p.set('product_variant_id',  String(f.product_variant_id));
    if (f.generic_product_id)  p = p.set('generic_product_id',  String(f.generic_product_id));
    if (f.category_id)         p = p.set('category_id',         String(f.category_id));
    if (f.status)              p = p.set('status', f.status);
    if (f.warehouse_id)        p = p.set('warehouse_id',         String(f.warehouse_id));
    if (f.cost_center_id)      p = p.set('cost_center_id',       String(f.cost_center_id));
    if (f.notes)               p = p.set('notes',                f.notes);
    if (f.per_page)            p = p.set('per_page',             String(f.per_page));
    if (f.page)                p = p.set('page',                 String(f.page));
    return this.http.get<PaginatedResponse<Batch>>(`${this.api}/batches`, { params: p });
  }

  getExpiringBatches(): Observable<ApiResponse<Batch[]>> {
    return this.http.get<ApiResponse<Batch[]>>(`${this.api}/batches/expiring`);
  }

  getExpiredBatches(): Observable<ApiResponse<Batch[]>> {
    return this.http.get<ApiResponse<Batch[]>>(`${this.api}/batches/expired`);
  }

  /** Paso 5 — Detalle de un lote individual (post-salida) */
  getBatchById(batchId: number): Observable<ApiResponse<BatchDetail>> {
    return this.http.get<ApiResponse<BatchDetail>>(`${this.api}/batches/${batchId}`);
  }

  /**
   * Paso 3 — Lotes del producto ordenados FEFO (expiration_date ASC)
   * @param availableForExit Si es true, solo devuelve lotes activos, no vencidos y con stock disponible
   *   (usar en salidas/transferencias). Sin este parámetro incluye también lotes vencidos
   *   (usar en devoluciones, ajustes y bajas).
   * @param warehouseId Si se indica, solo devuelve lotes con stock en alguna ubicación de ese
   *   almacén (usar en el selector de lote de la baja de inventario).
   */
  getProductBatches(productId: number, availableForExit = false, warehouseId?: number): Observable<ApiResponse<BatchDetail[]>> {
    let params = new HttpParams();
    if (availableForExit) params = params.set('available_for_exit', '1');
    if (warehouseId) params = params.set('warehouse_id', String(warehouseId));
    return this.http
      .get<ApiResponse<BatchDetail[]>>(`${this.api}/generic-products/${productId}/batches`, { params })
      .pipe(map((res) => ({ ...res, data: (res.data ?? []).map(withFreeQuantity) })));
  }

  /**
   * Saldos del producto en OTROS almacenes que vencen dentro de la ventana
   * configurada en el backend (SGA_EXIT_OTHER_WAREHOUSES_DAYS, 90 por defecto).
   * Solo informativo: no se pueden sacar desde la salida del almacén actual.
   */
  getOtherWarehousesExpiring(productId: number, excludeWarehouseId: number): Observable<ApiResponse<{ days: number; items: OtherWarehouseExpiringBatch[] }>> {
    const params = new HttpParams().set('exclude_warehouse_id', String(excludeWarehouseId));
    return this.http.get<ApiResponse<{ days: number; items: OtherWarehouseExpiringBatch[] }>>(
      `${this.api}/generic-products/${productId}/batches/other-warehouses-expiring`, { params });
  }

  // Stock
  getStock(f: { warehouse_id?: number; generic_product_id?: number; category_id?: number; cost_center_id?: number; notes?: string; per_page?: number; page?: number } = {}): Observable<PaginatedResponse<StockItem>> {
    let p = new HttpParams();
    if (f.warehouse_id)        p = p.set('warehouse_id',        String(f.warehouse_id));
    if (f.generic_product_id)  p = p.set('generic_product_id',  String(f.generic_product_id));
    if (f.category_id)         p = p.set('category_id',         String(f.category_id));
    if (f.cost_center_id)      p = p.set('cost_center_id',      String(f.cost_center_id));
    if (f.notes)               p = p.set('notes',               f.notes);
    if (f.per_page) p = p.set('per_page', String(f.per_page));
    if (f.page) p = p.set('page', String(f.page));
    return this.http.get<PaginatedResponse<StockItem>>(`${this.api}/stock`, { params: p });
  }

  getLowStock(): Observable<ApiResponse<StockItem[]>> {
    return this.http.get<ApiResponse<StockItem[]>>(`${this.api}/stock/low`);
  }

  /** Paso 2 — Resumen de stock por genérico y almacén */
  getStockSummary(warehouseId: number, genericProductId: number): Observable<ApiResponse<StockSummary>> {
    const params = new HttpParams()
      .set('warehouse_id',       String(warehouseId))
      .set('generic_product_id', String(genericProductId));
    return this.http.get<ApiResponse<StockSummary>>(`${this.api}/stock/summary`, { params });
  }

  /** Kits armables a partir del stock de componentes en un almacén. */
  getKitAvailability(kitGenericId: number, warehouseId: number): Observable<ApiResponse<{ generic_product_id: number; warehouse_id: number; available_kits: number }>> {
    const params = new HttpParams()
      .set('kit_generic_id', String(kitGenericId))
      .set('warehouse_id',   String(warehouseId));
    return this.http.get<ApiResponse<{ generic_product_id: number; warehouse_id: number; available_kits: number }>>(`${this.api}/stock/kit-availability`, { params });
  }

  // Movements
  getMovement(id: number): Observable<ApiResponse<Movement>> {
    return this.http.get<ApiResponse<Movement>>(`${this.api}/movements/${id}`);
  }

  /** Devuelve el comprobante completo con todas sus líneas y firmas. Usar para reimpresión. */
  getMovementDocument(id: number): Observable<ApiResponse<MovementDocument>> {
    return this.http.get<ApiResponse<MovementDocument>>(`${this.api}/movement-documents/${id}`);
  }

  getMovements(f: {
    warehouse_id?: number;
    warehouse_to_id?: number;
    product_variant_id?: number;
    generic_product_id?: number;
    category_id?: number;
    movement_type?: string;
    cost_center_id?: number;
    cost_center_type?: 'internal' | 'external';
    status?: DocumentStatus;
    notes?: string;
    date_from?: string;
    date_to?: string;
    seller?: string;
    referrer?: string;
    per_page?: number;
    page?: number;
  } = {}): Observable<PaginatedResponse<Movement>> {
    let p = new HttpParams();
    if (f.warehouse_id)        p = p.set('warehouse_id',        String(f.warehouse_id));
    if (f.warehouse_to_id)     p = p.set('warehouse_to_id',     String(f.warehouse_to_id));
    if (f.product_variant_id)  p = p.set('product_variant_id',  String(f.product_variant_id));
    if (f.generic_product_id)  p = p.set('generic_product_id',  String(f.generic_product_id));
    if (f.category_id)         p = p.set('category_id',         String(f.category_id));
    if (f.movement_type)    p = p.set('movement_type',    f.movement_type);
    if (f.cost_center_id)   p = p.set('cost_center_id',   String(f.cost_center_id));
    if (f.cost_center_type) p = p.set('cost_center_type', f.cost_center_type);
    if (f.status)           p = p.set('status',           f.status);
    if (f.notes)            p = p.set('notes',            f.notes);
    if (f.date_from)        p = p.set('date_from',        f.date_from);
    if (f.date_to)          p = p.set('date_to',          f.date_to);
    if (f.seller)           p = p.set('seller',           f.seller);
    if (f.referrer)         p = p.set('referrer',         f.referrer);
    if (f.per_page)         p = p.set('per_page',         String(f.per_page));
    if (f.page)             p = p.set('page',             String(f.page));
    return this.http.get<PaginatedResponse<Movement>>(`${this.api}/movements`, { params: p });
  }

  getMovementsReport(f: { date_from?: string; date_to?: string; type?: string } = {}): Observable<ApiResponse<MovementReport>> {
    let p = new HttpParams();
    if (f.date_from) p = p.set('date_from', f.date_from);
    if (f.date_to) p = p.set('date_to', f.date_to);
    if (f.type) p = p.set('type', f.type);
    return this.http.get<ApiResponse<MovementReport>>(`${this.api}/reports/movements`, { params: p });
  }

  entry(payload: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.api}/movements/entry`, payload);
  }
  exit(payload: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.api}/movements/exit`, payload);
  }
  transfer(payload: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.api}/movements/transfer`, payload);
  }
  adjustment(payload: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.api}/movements/adjustment`, payload);
  }
  return_(payload: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.api}/movements/return`, payload);
  }
  writeOff(batchId: number, notes?: string): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.api}/movements/write-off`, { batch_id: batchId, ...(notes ? { notes } : {}) });
  }
  /** Baja de inventario por daño, muestra, pérdida/robo o vencimiento — requiere `batch_id` y `location_id` elegidos explícitamente por el usuario (no aplica FEFO). */
  loss(payload: any): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.api}/movements/loss`, payload);
  }

  /** Confirma un documento de movimiento (id = movement_document.id). */
  confirmMovement(id: number, payload: ConfirmMovementPayload): Observable<ApiResponse<MovementDocument>> {
    return this.http.post<ApiResponse<MovementDocument>>(`${this.api}/movement-documents/${id}/confirm`, payload);
  }

  /** Anula un documento pendiente de firma; el registro se conserva con el motivo. */
  cancelDocument(id: number, reason: string): Observable<ApiResponse<MovementDocument>> {
    return this.http.post<ApiResponse<MovementDocument>>(`${this.api}/movement-documents/${id}/cancel`, { reason });
  }

  // ── Pendientes de firma ─────────────────────────────────────────

  getPendingSignatures(f: PendingFilters = {}): Observable<PaginatedResponse<MovementDocument>> {
    let p = new HttpParams();
    if (f.warehouse_id) p = p.set('warehouse_id', String(f.warehouse_id));
    if (f.level)        p = p.set('level', f.level);
    if (f.per_page)     p = p.set('per_page', String(f.per_page));
    if (f.page)         p = p.set('page', String(f.page));
    return this.http.get<PaginatedResponse<MovementDocument>>(`${this.api}/movement-documents/pending-signatures`, { params: p });
  }

  /** Comprobantes que esperan mi firma de recepción. */
  getAssignedToMe(): Observable<PaginatedResponse<MovementDocument>> {
    const params = new HttpParams().set('per_page', '100');
    return this.http.get<PaginatedResponse<MovementDocument>>(`${this.api}/movement-documents/assigned-to-me`, { params });
  }

  getReceptionDocument(id: number): Observable<ApiResponse<MovementDocument>> {
    return this.http.get<ApiResponse<MovementDocument>>(`${this.api}/movement-documents/${id}/reception`);
  }

  getReceivers(search: string): Observable<ApiResponse<ReceiverOption[]>> {
    const params = new HttpParams().set('search', search);
    return this.http.get<ApiResponse<ReceiverOption[]>>(`${this.api}/movement-documents/receivers`, { params });
  }

  /** Firma de entrega y asignación de quien recibe; el documento sigue pendiente. */
  signDelivery(id: number, payload: SignDeliveryPayload): Observable<ApiResponse<MovementDocument>> {
    return this.http.post<ApiResponse<MovementDocument>>(`${this.api}/movement-documents/${id}/sign-delivery`, payload);
  }

  /** Firma de recepción desde mi sesión. Sin `received_by` usa mi firma registrada. */
  signReception(id: number, received_by?: PadSignerPayload): Observable<ApiResponse<MovementDocument>> {
    return this.http.post<ApiResponse<MovementDocument>>(
      `${this.api}/movement-documents/${id}/sign-reception`, received_by ? { received_by } : {});
  }

  /** Busca usuarios internos activos por nombre o email. */
  searchUsers(search: string): Observable<ApiResponse<UserSearchResult[]>> {
    return this.http.get<ApiResponse<UserSearchResult[]>>(`${this.api}/auth/users`, { params: { search } });
  }

  /** Envía el comprobante de un documento confirmado por correo electrónico. */
  sendDocumentEmail(id: number, recipients: string[]): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(`${this.api}/movement-documents/${id}/send-email`, { recipients });
  }

  /** Obtiene una firma específica de un documento (id = movement_document.id). */
  getMovementSignature(id: number, role: 'delivered_by' | 'received_by'): Observable<ApiResponse<MovementSignatureRecord>> {
    return this.http.get<ApiResponse<MovementSignatureRecord>>(`${this.api}/movement-documents/${id}/signature/${role}`);
  }

  getCostCenters(f: { is_active?: boolean } = {}): Observable<ApiResponse<CostCenter[]>> {
    let p = new HttpParams();
    if (f.is_active !== undefined) p = p.set('is_active', String(f.is_active));
    return this.http.get<ApiResponse<CostCenter[]>>(`${this.api}/cost-centers`, { params: p });
  }

  getMedicalServices(f: { is_active?: boolean } = {}): Observable<ApiResponse<MedicalService[]>> {
    let p = new HttpParams();
    if (f.is_active !== undefined) p = p.set('is_active', String(f.is_active));
    return this.http.get<ApiResponse<MedicalService[]>>(`${this.api}/medical-services`, { params: p });
  }

  // ── Carga masiva de inventario inicial ──────────────────────────
  // Ver /mnt/trabajo/repos/Back/laravel/sga-bojanini/src/docs/frontend-initial-entries-import.md

  downloadInitialEntriesTemplate(warehouseId?: number): Observable<Blob> {
    let p = new HttpParams();
    if (warehouseId) p = p.set('warehouse_id', String(warehouseId));
    return this.http.get(`${this.api}/movements/initial-entries/template`, { params: p, responseType: 'blob' });
  }

  importInitialEntries(file: File, warehouseId?: number): Observable<ApiResponse<InitialEntriesImportResult>> {
    const fd = new FormData();
    fd.append('file', file);
    if (warehouseId) fd.append('warehouse_id', String(warehouseId));
    return this.http.post<ApiResponse<InitialEntriesImportResult>>(`${this.api}/movements/initial-entries/import`, fd);
  }
}
