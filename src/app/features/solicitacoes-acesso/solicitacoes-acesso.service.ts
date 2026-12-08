import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import {
  CancelarSolicitacaoAcessoRequest,
  CriarSolicitacaoAcessoRequest,
  FiltroSolicitacoesAcesso,
  IndeferirSolicitacaoAcessoRequest,
  LaboratorioOpcao,
  SolicitacaoAcessoItem,
} from './solicitacao-acesso.models';

@Injectable({ providedIn: 'root' })
export class SolicitacoesAcessoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/solicitacoes-acesso';

  listar(filtro: FiltroSolicitacoesAcesso): Observable<PageResponse<SolicitacaoAcessoItem>> {
    let params = new HttpParams().set('page', filtro.page).set('size', filtro.size);

    if (filtro.status) {
      params = params.set('status', filtro.status);
    }
    if (filtro.laboratorioId != null) {
      params = params.set('laboratorioId', filtro.laboratorioId);
    }
    if (filtro.busca?.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }

    return this.http.get<PageResponse<SolicitacaoAcessoItem>>(this.baseUrl, { params });
  }

  listarLaboratoriosAtivos(): Observable<LaboratorioOpcao[]> {
    return this.http
      .get<PageResponse<LaboratorioOpcao>>('/api/v1/laboratorios?status=ATIVO&page=0&size=100')
      .pipe(map((res) => res.content));
  }

  criar(payload: CriarSolicitacaoAcessoRequest): Observable<SolicitacaoAcessoItem> {
    return this.http.post<SolicitacaoAcessoItem>(this.baseUrl, payload);
  }

  aprovar(id: number): Observable<SolicitacaoAcessoItem> {
    return this.http.post<SolicitacaoAcessoItem>(`${this.baseUrl}/${id}/aprovar`, null);
  }

  indeferir(
    id: number,
    payload: IndeferirSolicitacaoAcessoRequest,
  ): Observable<SolicitacaoAcessoItem> {
    return this.http.post<SolicitacaoAcessoItem>(`${this.baseUrl}/${id}/indeferir`, payload);
  }

  cancelar(
    id: number,
    payload: CancelarSolicitacaoAcessoRequest,
  ): Observable<SolicitacaoAcessoItem> {
    return this.http.post<SolicitacaoAcessoItem>(`${this.baseUrl}/${id}/cancelar`, payload);
  }
}
