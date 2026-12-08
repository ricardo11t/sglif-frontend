import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import {
  FiltroPortalPublico,
  LaboratorioPublicoDetalhe,
  LaboratorioPublicoResumo,
  PortalPublicoFiltros,
} from './portal-publico.models';

@Injectable({ providedIn: 'root' })
export class PortalPublicoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/public/laboratorios';

  listar(filtro: FiltroPortalPublico): Observable<PageResponse<LaboratorioPublicoResumo>> {
    let params = new HttpParams().set('page', String(filtro.page)).set('size', String(filtro.size));

    const bloco = filtro.bloco?.trim();
    if (bloco) {
      params = params.set('bloco', bloco);
    }

    const curso = filtro.curso?.trim();
    if (curso) {
      params = params.set('curso', curso);
    }

    if (filtro.estadoOperacional) {
      params = params.set('estadoOperacional', filtro.estadoOperacional);
    }

    const busca = filtro.busca?.trim();
    if (busca) {
      params = params.set('busca', busca);
    }

    return this.http.get<PageResponse<LaboratorioPublicoResumo>>(this.baseUrl, { params });
  }

  listarFiltros(): Observable<PortalPublicoFiltros> {
    return this.http.get<PortalPublicoFiltros>(`${this.baseUrl}/filtros`);
  }

  buscarPorId(id: number): Observable<LaboratorioPublicoDetalhe> {
    return this.http.get<LaboratorioPublicoDetalhe>(`${this.baseUrl}/${id}`);
  }
}
