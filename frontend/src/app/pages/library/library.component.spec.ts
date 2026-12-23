import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '../../models/api.models';
import { AuthService } from '../../services/auth.service';
import { LibraryComponent } from './library.component';

describe('LibraryComponent', () => {
  let httpMock: HttpTestingController;
  let auth: AuthService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LibraryComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should show paywall lock overlay when 30-day trial is expired', async () => {
    auth.updateUser({
      id: 9,
      name: 'Expirado',
      email: 'exp@nexus.dev',
      created_at: '2026-01-01T00:00:00Z',
      trial_ends_at: '2026-01-31T00:00:00Z',
      subscription_status: 'expired',
      subscription_ends_at: null,
      current_plan: null,
      access: {
        has_access: false,
        status: 'expired',
        requires_payment: true,
        trial_active: false,
        trial_ends_at: '2026-01-31T00:00:00Z',
        trial_days_remaining: 0,
        subscription_active: false,
        subscription_ends_at: null,
        subscription_days_remaining: 0,
        current_plan: null,
        message: 'Seu período gratuito de 30 dias encerrou.',
      },
    });

    const fixture = TestBed.createComponent(LibraryComponent);
    fixture.detectChanges();

    httpMock.expectOne(`${API_BASE_URL}/auth/me`).flush({
      user: auth.user(),
      seller_name: 'Matheus de Souza',
      site_name: 'Info Power Nexus',
    });
    httpMock.expectOne(`${API_BASE_URL}/content`).flush({
      total: 1,
      seller_name: 'Matheus de Souza',
      items: [
        {
          id: 1,
          slug: 'ebook-1',
          title: 'Ebook Teste',
          subtitle: 'Sub',
          description: 'Desc',
          content_type: 'ebook',
          category: 'Backend',
          level: 'Intermediário',
          author: 'Matheus de Souza',
          cover_gradient: 'linear-gradient(135deg,#000,#111)',
          duration_or_pages: '100 páginas',
          is_featured: true,
          chapters_count: 4,
        },
      ],
    });

    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('encerrado');
    expect(el.querySelector('[data-testid="paywall-badge"]')).toBeTruthy();
  });
});
