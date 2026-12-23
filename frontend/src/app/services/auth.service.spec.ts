import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL, AuthResponse } from '../models/api.models';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AuthService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should register user and persist 30-day free trial session', () => {
    const mockResponse: AuthResponse = {
      message: 'Conta criada!',
      token: 'jwt-test-token',
      seller_name: 'Matheus de Souza',
      site_name: 'Info Power Nexus',
      user: {
        id: 1,
        name: 'Maria',
        email: 'maria@nexus.dev',
        created_at: '2026-01-01T00:00:00Z',
        trial_ends_at: '2026-01-31T00:00:00Z',
        subscription_status: 'trial',
        subscription_ends_at: null,
        current_plan: null,
        access: {
          has_access: true,
          status: 'trial',
          requires_payment: false,
          trial_active: true,
          trial_ends_at: '2026-01-31T00:00:00Z',
          trial_days_remaining: 30,
          subscription_active: false,
          subscription_ends_at: null,
          subscription_days_remaining: 0,
          current_plan: null,
          message: 'Período gratuito ativo: restam 30 dia(s).',
        },
      },
    };

    service.register('Maria', 'maria@nexus.dev', 'Senha123').subscribe((res) => {
      expect(res.token).toBe('jwt-test-token');
    });

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/register`);
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.hasActiveAccess()).toBe(true);
    expect(service.access()?.trial_days_remaining).toBe(30);
    expect(localStorage.getItem('ipn_jwt_token')).toBe('jwt-test-token');
  });

  it('should clear token and user profile on logout', () => {
    localStorage.setItem('ipn_jwt_token', 'old-token');
    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
    expect(localStorage.getItem('ipn_jwt_token')).toBeNull();
  });
});
