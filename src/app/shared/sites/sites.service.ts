import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../core/models/api-response.model';
import { Site, SitePayload } from './site.model';

@Injectable({ providedIn: 'root' })
export class SitesService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/sites`;

  list(onlyActive?: boolean): Observable<ApiResponse<Site[]>> {
    const params = onlyActive === undefined ? new HttpParams() : new HttpParams().set('is_active', onlyActive ? '1' : '0');
    return this.http.get<ApiResponse<Site[]>>(this.api, { params });
  }

  save(payload: SitePayload, id?: number): Observable<ApiResponse<Site>> {
    return id
      ? this.http.put<ApiResponse<Site>>(`${this.api}/${id}`, payload)
      : this.http.post<ApiResponse<Site>>(this.api, payload);
  }

  delete(id: number): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.api}/${id}`);
  }
}
