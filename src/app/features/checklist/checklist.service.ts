import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import {
  ChecklistDetalhe,
  ChecklistRegistradoResponse,
  ChecklistResumo,
  GeracaoChamadosChecklistResponse,
  ItemAfericaoLaboratorio,
  LaboratorioOption,
  RegistrarChecklistPayload,
} from './checklist.models';

@Injectable({ providedIn: 'root' })
export class ChecklistService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/checklists';

  listarLaboratoriosAtivos(): Observable<LaboratorioOption[]> {
    const params = new HttpParams().set('status', 'ATIVO').set('page', 0).set('size', 200);
    return this.http
      .get<PageResponse<LaboratorioOption>>('/api/v1/laboratorios', { params })
      .pipe(map((res) => res.content));
  }

  listarItensParaAfericao(labId: number): Observable<ItemAfericaoLaboratorio[]> {
    return this.http.get<ItemAfericaoLaboratorio[]>(
      `${this.baseUrl}/laboratorios/${labId}/itens-afericao`,
    );
  }

  registrarChecklist(
    payload: RegistrarChecklistPayload,
  ): Observable<ChecklistRegistradoResponse> {
    return this.http.post<ChecklistRegistradoResponse>(this.baseUrl, payload);
  }

  gerarChamados(checklistId: number): Observable<GeracaoChamadosChecklistResponse> {
    return this.http.post<GeracaoChamadosChecklistResponse>(
      `${this.baseUrl}/${checklistId}/gerar-chamados`,
      {},
    );
  }

  listarHistorico(
    laboratorioId: number | null,
    page: number,
    size: number,
  ): Observable<PageResponse<ChecklistResumo>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (laboratorioId != null) {
      params = params.set('laboratorioId', laboratorioId);
    }
    return this.http.get<PageResponse<ChecklistResumo>>(this.baseUrl, { params });
  }

  buscarDetalhe(checklistId: number): Observable<ChecklistDetalhe> {
    return this.http.get<ChecklistDetalhe>(`${this.baseUrl}/${checklistId}`);
  }
}
