import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import {
  AbrirChamadoPayload,
  ChamadoDetalhe,
  ChamadoResumo,
  DocenteChamadoOption,
  EquipamentoOpcaoChamado,
  FiltroChamados,
  LaboratorioChamadoOption,
  OrdemServicoCriadaResumo,
  TecnicoChamadoOption,
  TriarChamadoPayload,
} from './chamado.models';

@Injectable({ providedIn: 'root' })
export class ChamadosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/chamados';

  listar(filtro: FiltroChamados): Observable<PageResponse<ChamadoResumo>> {
    let params = new HttpParams().set('page', filtro.page).set('size', filtro.size);

    if (filtro.statusChamado) {
      params = params.set('statusChamado', filtro.statusChamado);
    }
    if (filtro.tipoChamado) {
      params = params.set('tipoChamado', filtro.tipoChamado);
    }
    if (filtro.prioridade) {
      params = params.set('prioridade', filtro.prioridade);
    }
    if (filtro.categoriaProblema) {
      params = params.set('categoriaProblema', filtro.categoriaProblema);
    }
    if (filtro.laboratorioId != null) {
      params = params.set('laboratorioId', filtro.laboratorioId);
    }
    if (filtro.busca?.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }

    return this.http.get<PageResponse<ChamadoResumo>>(this.baseUrl, { params });
  }

  buscarPorId(id: number): Observable<ChamadoDetalhe> {
    return this.http.get<ChamadoDetalhe>(`${this.baseUrl}/${id}`);
  }

  listarEquipamentosOpcoes(labId: number): Observable<EquipamentoOpcaoChamado[]> {
    return this.http.get<EquipamentoOpcaoChamado[]>(
      `${this.baseUrl}/laboratorios/${labId}/equipamentos-opcoes`,
    );
  }

  abrir(payload: AbrirChamadoPayload): Observable<ChamadoDetalhe> {
    return this.http.post<ChamadoDetalhe>(this.baseUrl, payload);
  }

  triar(id: number, payload: TriarChamadoPayload): Observable<ChamadoDetalhe> {
    return this.http.patch<ChamadoDetalhe>(`${this.baseUrl}/${id}/triar`, payload);
  }

  solicitarInformacao(id: number, mensagem: string): Observable<ChamadoDetalhe> {
    return this.http.post<ChamadoDetalhe>(`${this.baseUrl}/${id}/solicitar-informacao`, {
      mensagem,
    });
  }

  responderInformacao(id: number, mensagem: string): Observable<ChamadoDetalhe> {
    return this.http.post<ChamadoDetalhe>(`${this.baseUrl}/${id}/responder-informacao`, {
      mensagem,
    });
  }

  adicionarComentarioInterno(id: number, mensagem: string): Observable<ChamadoDetalhe> {
    return this.http.post<ChamadoDetalhe>(`${this.baseUrl}/${id}/comentarios`, { mensagem });
  }

  cancelar(id: number, motivoCancelamento: string): Observable<ChamadoDetalhe> {
    return this.http.post<ChamadoDetalhe>(`${this.baseUrl}/${id}/cancelar`, {
      motivoCancelamento,
    });
  }

  abrirOrdemServico(idChamado: number): Observable<OrdemServicoCriadaResumo> {
    return this.http.post<OrdemServicoCriadaResumo>('/api/v1/ordens-servico', { idChamado });
  }

  listarLaboratoriosAtivos(): Observable<LaboratorioChamadoOption[]> {
    const params = new HttpParams().set('status', 'ATIVO').set('page', 0).set('size', 200);
    return this.http
      .get<PageResponse<LaboratorioChamadoOption>>('/api/v1/laboratorios', { params })
      .pipe(map((res) => res.content));
  }

  listarDocentesAtivos(): Observable<DocenteChamadoOption[]> {
    return this.http.get<DocenteChamadoOption[]>('/api/v1/usuarios/docentes-ativos');
  }

  listarTecnicosAtivos(): Observable<TecnicoChamadoOption[]> {
    return this.http.get<TecnicoChamadoOption[]>('/api/v1/usuarios/tecnicos-ativos');
  }
}
