import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import { FiltroAuditoria, LogAuditoria } from './auditoria.models';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/auditoria';

  listar(filtro: FiltroAuditoria): Observable<PageResponse<LogAuditoria>> {
    let params = new HttpParams()
      .set('page', filtro.page)
      .set('size', filtro.size);

    if (filtro.entidade?.trim()) {
      params = params.set('entidade', filtro.entidade.trim().toUpperCase());
    }
    if (filtro.acao) {
      params = params.set('acao', filtro.acao);
    }
    if (filtro.idUsuario?.trim()) {
      const parsedId = Number(filtro.idUsuario.trim());
      if (Number.isFinite(parsedId) && parsedId > 0) {
        params = params.set('idUsuario', parsedId);
      }
    }
    if (filtro.inicio) {
      const isoInicio = toIsoInstant(filtro.inicio);
      if (isoInicio) {
        params = params.set('inicio', isoInicio);
      }
    }
    if (filtro.fim) {
      const isoFim = toIsoInstant(filtro.fim);
      if (isoFim) {
        params = params.set('fim', isoFim);
      }
    }

    return this.http.get<PageResponse<LogAuditoria>>(this.baseUrl, { params });
  }
}

function toIsoInstant(value: string): string | null {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
