import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface CredencialDemoHomolog {
  perfil: string;
  email: string;
  matricula: string;
  senha: string;
}

export interface HomologStatusResponse {
  habilitado: boolean;
  ativo: boolean;
  credenciaisDemo: CredencialDemoHomolog[];
}

@Injectable({ providedIn: 'root' })
export class HomologService {
  private readonly http = inject(HttpClient);

  private readonly statusSignal = signal<HomologStatusResponse>({
    habilitado: false,
    ativo: false,
    credenciaisDemo: [],
  });

  readonly status = this.statusSignal.asReadonly();
  readonly isHomologActive = computed(() => this.statusSignal().ativo);
  readonly isHomologEnabled = computed(() => this.statusSignal().habilitado);

  loadStatus(): Observable<HomologStatusResponse> {
    return this.http
      .get<HomologStatusResponse>('/api/v1/homolog/status', { withCredentials: true })
      .pipe(tap((res) => this.statusSignal.set(res)));
  }

  validarToken(token: string): Observable<HomologStatusResponse> {
    return this.http
      .post<HomologStatusResponse>(
        '/api/v1/homolog/validar',
        { token },
        { withCredentials: true },
      )
      .pipe(tap((res) => this.statusSignal.set(res)));
  }

  sair(): Observable<HomologStatusResponse> {
    return this.http
      .post<HomologStatusResponse>('/api/v1/homolog/sair', {}, { withCredentials: true })
      .pipe(tap((res) => this.statusSignal.set(res)));
  }
}
