import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import {
  AtualizarPecaEstoquePayload,
  CriarPecaEstoquePayload,
  FiltroOrdensServico,
  FiltroPecasEstoque,
  OrdemServicoDetalhe,
  OrdemServicoResumo,
  PecaEstoque,
  RegistrarBaixaPecaPayload,
} from './ordem-servico.models';

@Injectable({ providedIn: 'root' })
export class OrdensServicoService {
  private readonly http = inject(HttpClient);
  private readonly osUrl = '/api/v1/ordens-servico';
  private readonly pecasUrl = '/api/v1/pecas-estoque';

  listarOrdensServico(filtro: FiltroOrdensServico): Observable<PageResponse<OrdemServicoResumo>> {
    let params = new HttpParams().set('page', filtro.page).set('size', filtro.size);
    if (filtro.statusReparo) {
      params = params.set('statusReparo', filtro.statusReparo);
    }
    if (filtro.busca?.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }
    return this.http.get<PageResponse<OrdemServicoResumo>>(this.osUrl, { params });
  }

  buscarOrdemServico(id: number): Observable<OrdemServicoDetalhe> {
    return this.http.get<OrdemServicoDetalhe>(`${this.osUrl}/${id}`);
  }

  registrarDiagnostico(id: number, diagnosticoTecnico: string): Observable<OrdemServicoDetalhe> {
    return this.http.patch<OrdemServicoDetalhe>(`${this.osUrl}/${id}/diagnostico`, {
      diagnosticoTecnico,
    });
  }

  pausarOrdemServico(id: number, motivo: string): Observable<OrdemServicoDetalhe> {
    return this.http.post<OrdemServicoDetalhe>(`${this.osUrl}/${id}/pausar`, { motivo });
  }

  retomarOrdemServico(id: number): Observable<OrdemServicoDetalhe> {
    return this.http.post<OrdemServicoDetalhe>(`${this.osUrl}/${id}/retomar`, {});
  }

  registrarBaixaPeca(
    id: number,
    payload: RegistrarBaixaPecaPayload,
  ): Observable<OrdemServicoDetalhe> {
    return this.http.post<OrdemServicoDetalhe>(`${this.osUrl}/${id}/baixas-peca`, payload);
  }

  encerrarOrdemServico(
    id: number,
    diagnosticoTecnico?: string | null,
  ): Observable<OrdemServicoDetalhe> {
    return this.http.post<OrdemServicoDetalhe>(`${this.osUrl}/${id}/encerrar`, {
      diagnosticoTecnico: diagnosticoTecnico ?? null,
    });
  }

  listarPecasEstoque(filtro: FiltroPecasEstoque): Observable<PageResponse<PecaEstoque>> {
    let params = new HttpParams()
      .set('page', filtro.page)
      .set('size', filtro.size)
      .set('incluirInativas', String(Boolean(filtro.incluirInativas)));
    if (filtro.busca?.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }
    return this.http.get<PageResponse<PecaEstoque>>(this.pecasUrl, { params });
  }

  criarPecaEstoque(payload: CriarPecaEstoquePayload): Observable<PecaEstoque> {
    return this.http.post<PecaEstoque>(this.pecasUrl, payload);
  }

  atualizarPecaEstoque(id: number, payload: AtualizarPecaEstoquePayload): Observable<PecaEstoque> {
    return this.http.put<PecaEstoque>(`${this.pecasUrl}/${id}`, payload);
  }

  entradaEstoque(id: number, quantidade: number): Observable<PecaEstoque> {
    return this.http.patch<PecaEstoque>(`${this.pecasUrl}/${id}/entrada`, { quantidade });
  }

  inativarPecaEstoque(id: number): Observable<PecaEstoque> {
    return this.http.patch<PecaEstoque>(`${this.pecasUrl}/${id}/inativar`, {});
  }
}
