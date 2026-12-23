import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL, AccessInfo, AuthResponse, UserProfile } from '../models/api.models';

const TOKEN_KEY = 'ipn_jwt_token';
const USER_KEY = 'ipn_user_profile';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly token = signal<string | null>(this.readStorage(TOKEN_KEY));
  readonly user = signal<UserProfile | null>(this.readUserStorage());
  readonly isAuthenticated = computed(() => Boolean(this.token() && this.user()));
  readonly access = computed<AccessInfo | null>(() => this.user()?.access ?? null);
  readonly hasActiveAccess = computed(() => this.user()?.access?.has_access ?? false);

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_BASE_URL}/auth/register`, { name, email, password })
      .pipe(tap((res) => this.persistSession(res.token, res.user)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_BASE_URL}/auth/login`, { email, password })
      .pipe(tap((res) => this.persistSession(res.token, res.user)));
  }

  refreshProfile(): Observable<{ user: UserProfile; seller_name: string; site_name: string }> {
    return this.http
      .get<{ user: UserProfile; seller_name: string; site_name: string }>(`${API_BASE_URL}/auth/me`)
      .pipe(tap((res) => this.updateUser(res.user)));
  }

  updateUser(user: UserProfile): void {
    this.user.set(user);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  }

  logout(): void {
    this.token.set(null);
    this.user.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignore storage errors
    }
  }

  private persistSession(token: string, user: UserProfile): void {
    this.token.set(token);
    this.user.set(user);
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  }

  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private readUserStorage(): UserProfile | null {
    const raw = this.readStorage(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  }
}
