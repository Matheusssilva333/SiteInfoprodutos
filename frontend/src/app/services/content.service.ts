import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, AccessInfo, ContentItem, MetaResponse } from '../models/api.models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  getMeta(): Observable<MetaResponse> {
    return this.http.get<MetaResponse>(`${API_BASE_URL}/meta`);
  }

  getCatalog(type?: 'ebook' | 'videoaula' | ''): Observable<{ items: ContentItem[]; total: number; seller_name: string }> {
    const query = type ? `?type=${type}` : '';
    return this.http.get<{ items: ContentItem[]; total: number; seller_name: string }>(`${API_BASE_URL}/content${query}`);
  }

  getContentDetail(id: number): Observable<{ item: ContentItem; access: AccessInfo }> {
    return this.http.get<{ item: ContentItem; access: AccessInfo }>(`${API_BASE_URL}/content/${id}`);
  }

  getDownloadUrl(id: number): string {
    const token = this.auth.token() ?? '';
    return `${API_BASE_URL}/content/${id}/download?token=${encodeURIComponent(token)}`;
  }
}
