import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PageResponse } from '../../shared/models/api.models';
import {
  AlterarStatusLaboratorioPayload,
  AtualizarLaboratorioPayload,
  CriarDisciplinaPayload,
  CriarLaboratorioPayload,
  CriarVinculoDocentePayload,
  Disciplina,
  DocenteOption,
  FiltroLaboratorios,
  Laboratorio,
  VinculoDocente,
} from './laboratorio.models';

@Injectable({ providedIn: 'root' })
export class LaboratoriosService {
  private readonly http = inject(HttpClient);
  private readonly labsUrl = '/api/v1/laboratorios';
  private readonly disciplinasUrl = '/api/v1/disciplinas';

  listar(filtro: FiltroLaboratorios): Observable<PageResponse<Laboratorio>> {
    let params = new HttpParams()
      .set('page', filtro.page)
      .set('size', filtro.size);

    if (filtro.busca?.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }
    if (filtro.bloco?.trim()) {
      params = params.set('bloco', filtro.bloco.trim());
    }
    if (filtro.curso?.trim()) {
      params = params.set('curso', filtro.curso.trim());
    }
    if (filtro.status) {
      params = params.set('status', filtro.status);
    }

    return this.http.get<PageResponse<Laboratorio>>(this.labsUrl, { params });
  }

  buscarPorId(id: number): Observable<Laboratorio> {
    return this.http.get<Laboratorio>(`${this.labsUrl}/${id}`);
  }

  criar(payload: CriarLaboratorioPayload): Observable<Laboratorio> {
    return this.http.post<Laboratorio>(this.labsUrl, payload);
  }

  atualizar(id: number, payload: AtualizarLaboratorioPayload): Observable<Laboratorio> {
    return this.http.put<Laboratorio>(`${this.labsUrl}/${id}`, payload);
  }

  alterarStatus(id: number, payload: AlterarStatusLaboratorioPayload): Observable<Laboratorio> {
    return this.http.patch<Laboratorio>(`${this.labsUrl}/${id}/status`, payload);
  }

  listarVinculos(idLaboratorio: number): Observable<VinculoDocente[]> {
    return this.http.get<VinculoDocente[]>(`${this.labsUrl}/${idLaboratorio}/vinculos`);
  }

  vincularDocente(
    idLaboratorio: number,
    payload: CriarVinculoDocentePayload,
  ): Observable<VinculoDocente> {
    return this.http.post<VinculoDocente>(`${this.labsUrl}/${idLaboratorio}/vinculos`, payload);
  }

  revogarVinculo(idLaboratorio: number, idVinculo: number): Observable<void> {
    return this.http.patch<void>(
      `${this.labsUrl}/${idLaboratorio}/vinculos/${idVinculo}/revogar`,
      {},
    );
  }

  listarDocentesAtivos(busca = ''): Observable<DocenteOption[]> {
    let params = new HttpParams();
    if (busca.trim()) {
      params = params.set('busca', busca.trim());
    }
    return this.http.get<DocenteOption[]>('/api/v1/usuarios/docentes-ativos', { params });
  }

  listarDisciplinas(idLaboratorio?: number): Observable<Disciplina[]> {
    let params = new HttpParams();
    if (idLaboratorio !== undefined) {
      params = params.set('idLaboratorio', idLaboratorio);
    }

    return this.http
      .get<Disciplina[] | PageResponse<Disciplina>>(this.disciplinasUrl, { params })
      .pipe(map((res) => (Array.isArray(res) ? res : res.content)));
  }

  criarDisciplina(payload: CriarDisciplinaPayload): Observable<Disciplina> {
    return this.http.post<Disciplina>(this.disciplinasUrl, payload);
  }

  encerrarDisciplina(idDisciplina: number): Observable<void> {
    return this.http.patch<void>(`${this.disciplinasUrl}/${idDisciplina}/encerrar`, {});
  }
}
