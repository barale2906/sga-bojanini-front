import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';

export interface PendingSignatureSummary {
  total: number;
  warning: number;
  overdue: number;
  assigned_to_me: number;
  warning_days: number;
  overdue_days: number;
}

const POLLING_MS = 60_000;

/** Conteo de movimientos sin firmar, para los avisos visibles en toda la aplicación. */
@Injectable({ providedIn: 'root' })
export class PendingSignatureService {
  private http = inject(HttpClient);
  private state = signal<PendingSignatureSummary | null>(null);
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly summary = this.state.asReadonly();

  startPolling(): void {
    this.refresh();
    this.timer ??= setInterval(() => this.refresh(), POLLING_MS);
  }

  stopPolling(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.state.set(null);
  }

  refresh(): void {
    this.http
      .get<ApiResponse<PendingSignatureSummary>>(`${environment.apiUrl}/movement-documents/pending-signatures/summary`)
      .subscribe({ next: (res) => this.state.set(res.data), error: () => {} });
  }
}
