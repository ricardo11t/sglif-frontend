import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DashboardFiltroParams,
  DashboardFiltrosResponse,
  DashboardMetricasResponse,
} from './dashboard.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/dashboard';

  listarFiltros(): Observable<DashboardFiltrosResponse> {
    return this.http.get<DashboardFiltrosResponse>(`${this.baseUrl}/filtros`);
  }

  consultarMetricas(filtro: DashboardFiltroParams): Observable<DashboardMetricasResponse> {
    let params = new HttpParams().set('periodo', filtro.periodo);

    if (filtro.periodo === 'PERSONALIZADO') {
      const dataInicio = filtro.dataInicio?.trim();
      const dataFim = filtro.dataFim?.trim();
      if (dataInicio) {
        params = params.set('dataInicio', dataInicio);
      }
      if (dataFim) {
        params = params.set('dataFim', dataFim);
      }
    }

    const bloco = filtro.bloco?.trim();
    if (bloco) {
      params = params.set('bloco', bloco);
    }

    const categoriaEquipamento = filtro.categoriaEquipamento?.trim();
    if (categoriaEquipamento) {
      params = params.set('categoriaEquipamento', categoriaEquipamento);
    }

    if (filtro.tipoChamado) {
      params = params.set('tipoChamado', filtro.tipoChamado);
    }

    return this.http.get<DashboardMetricasResponse>(`${this.baseUrl}/metricas`, { params });
  }
}
