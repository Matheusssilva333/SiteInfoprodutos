import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  API_BASE_URL,
  AccessInfo,
  CreatePreferenceResponse,
  PaymentRecord,
  Plan,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);

  getPlans(): Observable<{ site_name: string; seller_name: string; trial_days: number; plans: Plan[] }> {
    return this.http.get<{ site_name: string; seller_name: string; trial_days: number; plans: Plan[] }>(
      `${API_BASE_URL}/plans`
    );
  }

  createPreference(planCode: string): Observable<CreatePreferenceResponse> {
    return this.http.post<CreatePreferenceResponse>(`${API_BASE_URL}/payments/create-preference`, {
      plan_code: planCode,
    });
  }

  simulateApproval(
    externalReference: string
  ): Observable<{ message: string; payment: PaymentRecord; access: AccessInfo }> {
    return this.http.post<{ message: string; payment: PaymentRecord; access: AccessInfo }>(
      `${API_BASE_URL}/payments/simulate-approval`,
      { external_reference: externalReference }
    );
  }

  getStatus(externalReference: string): Observable<{ payment: PaymentRecord; access: AccessInfo }> {
    return this.http.get<{ payment: PaymentRecord; access: AccessInfo }>(
      `${API_BASE_URL}/payments/status/${encodeURIComponent(externalReference)}`
    );
  }

  getHistory(): Observable<{ payments: PaymentRecord[]; total: number; seller_name: string }> {
    return this.http.get<{ payments: PaymentRecord[]; total: number; seller_name: string }>(
      `${API_BASE_URL}/payments/history`
    );
  }
}
