import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, firstValueFrom, map, shareReplay, tap, throwError } from 'rxjs';
import {
  AlterarSenhaRequest,
  AuthTokenResponse,
  LoginRequest,
  PerfilAcesso,
  UsuarioAutenticado,
} from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  // Access Token armazenado exclusivamente em memória (nunca em localStorage/sessionStorage).
  private readonly _accessToken = signal<string | null>(null);
  private readonly _currentUser = signal<UsuarioAutenticado | null>(null);
  private readonly _sessionInitialized = signal(false);

  private refreshInFlight$: Observable<AuthTokenResponse> | null = null;

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(
    () => this._accessToken() !== null && this._currentUser() !== null,
  );
  readonly perfil = computed<PerfilAcesso | null>(
    () => this._currentUser()?.perfilAcesso ?? null,
  );
  readonly sessionInitialized = this._sessionInitialized.asReadonly();

  getAccessToken(): string | null {
    return this._accessToken();
  }

  async initializeSession(): Promise<void> {
    if (this._sessionInitialized()) {
      return;
    }

    try {
      await firstValueFrom(this.refresh());
    } catch {
      this.clearSession();
    } finally {
      this._sessionInitialized.set(true);
    }
  }

  login(payload: LoginRequest): Observable<AuthTokenResponse> {
    return this.http
      .post<AuthTokenResponse>('/api/v1/auth/login', payload, {
        withCredentials: true,
      })
      .pipe(tap((response) => this.applyAuthResponse(response)));
  }

  refresh(): Observable<AuthTokenResponse> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    this.refreshInFlight$ = this.http
      .post<AuthTokenResponse>(
        '/api/v1/auth/refresh',
        {},
        {
          withCredentials: true,
        },
      )
      .pipe(
        tap((response) => this.applyAuthResponse(response)),
        catchError((error: unknown) => {
          this.clearSession();
          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

    return this.refreshInFlight$;
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(
        '/api/v1/auth/logout',
        {},
        {
          withCredentials: true,
        },
      )
      .pipe(
        map(() => undefined),
        finalize(() => this.clearSession()),
      );
  }

  alterarSenha(payload: AlterarSenhaRequest): Observable<void> {
    return this.http
      .post<void>('/api/v1/auth/alterar-senha', payload, {
        withCredentials: true,
      })
      .pipe(map(() => undefined));
  }

  fetchMe(): Observable<UsuarioAutenticado> {
    return this.http
      .get<UsuarioAutenticado>('/api/v1/auth/me', {
        withCredentials: true,
      })
      .pipe(tap((user) => this._currentUser.set(user)));
  }

  hasAnyRole(roles: readonly PerfilAcesso[]): boolean {
    const current = this.perfil();
    return current !== null && roles.includes(current);
  }

  getDefaultRouteForRole(perfil: PerfilAcesso | null = this.perfil()): string {
    switch (perfil) {
      case 'ADMINISTRADOR':
      case 'DOCENTE':
      case 'TECNICO':
      case 'ALUNO':
        return '/inicio';
      default:
        return '/login';
    }
  }

  clearSession(): void {
    this._accessToken.set(null);
    this._currentUser.set(null);
  }

  private applyAuthResponse(response: AuthTokenResponse): void {
    this._accessToken.set(response.accessToken);
    this._currentUser.set(response.usuario);
    this._sessionInitialized.set(true);
  }
}
