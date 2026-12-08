import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import {
  AtualizarEquipamentoPayload,
  CriarEquipamentoPayload,
  Equipamento,
  FiltroEquipamentos,
  FiltroMovimentacoes,
  LaboratorioOption,
  Movimentacao,
  SolicitarMovimentacaoPayload,
} from './inventario.models';

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly http = inject(HttpClient);
  private readonly equipamentosUrl = '/api/v1/equipamentos';
  private readonly movimentacoesUrl = '/api/v1/movimentacoes';

  listarEquipamentos(filtro: FiltroEquipamentos): Observable<PageResponse<Equipamento>> {
    let params = new HttpParams()
      .set('page', filtro.page)
      .set('size', filtro.size)
      .set('incluirInativos', String(Boolean(filtro.incluirInativos)));

    if (filtro.laboratorioId != null) {
      params = params.set('laboratorioId', filtro.laboratorioId);
    }
    if (filtro.statusOperacional) {
      params = params.set('statusOperacional', filtro.statusOperacional);
    }
    if (filtro.categoria?.trim()) {
      params = params.set('categoria', filtro.categoria.trim());
    }
    if (filtro.busca?.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }

    return this.http.get<PageResponse<Equipamento>>(this.equipamentosUrl, { params });
  }

  cadastrarEquipamento(payload: CriarEquipamentoPayload): Observable<Equipamento> {
    return this.http.post<Equipamento>(this.equipamentosUrl, payload);
  }

  atualizarEquipamento(id: number, payload: AtualizarEquipamentoPayload): Observable<Equipamento> {
    return this.http.put<Equipamento>(`${this.equipamentosUrl}/${id}`, payload);
  }

  inativarEquipamento(id: number): Observable<Equipamento> {
    return this.http.patch<Equipamento>(`${this.equipamentosUrl}/${id}/inativar`, {});
  }

  listarMovimentacoes(filtro: FiltroMovimentacoes): Observable<PageResponse<Movimentacao>> {
    let params = new HttpParams().set('page', filtro.page).set('size', filtro.size);

    if (filtro.statusChamado) {
      params = params.set('statusChamado', filtro.statusChamado);
    }
    if (filtro.laboratorioOrigemId != null) {
      params = params.set('laboratorioOrigemId', filtro.laboratorioOrigemId);
    }
    if (filtro.laboratorioDestinoId != null) {
      params = params.set('laboratorioDestinoId', filtro.laboratorioDestinoId);
    }
    if (filtro.equipamentoId != null) {
      params = params.set('equipamentoId', filtro.equipamentoId);
    }

    return this.http.get<PageResponse<Movimentacao>>(this.movimentacoesUrl, { params });
  }

  solicitarMovimentacao(payload: SolicitarMovimentacaoPayload): Observable<Movimentacao> {
    return this.http.post<Movimentacao>(this.movimentacoesUrl, payload);
  }

  confirmarRecebimento(chamadoId: number): Observable<Movimentacao> {
    return this.http.post<Movimentacao>(
      `${this.movimentacoesUrl}/${chamadoId}/confirmar-recebimento`,
      {},
    );
  }

  cancelarMovimentacao(chamadoId: number, motivoCancelamento: string): Observable<Movimentacao> {
    return this.http.post<Movimentacao>(`${this.movimentacoesUrl}/${chamadoId}/cancelar`, {
      motivoCancelamento,
    });
  }

  listarLaboratorios(): Observable<LaboratorioOption[]> {
    const params = new HttpParams().set('page', 0).set('size', 200);
    return this.http
      .get<PageResponse<LaboratorioOption>>('/api/v1/laboratorios', { params })
      .pipe(map((res) => res.content));
  }
}
