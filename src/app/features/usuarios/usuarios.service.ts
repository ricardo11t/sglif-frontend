import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { StatusConta } from '../../core/auth/auth.models';
import { PageResponse } from '../../shared/models/api.models';
import {
  AtualizarUsuarioPayload,
  CriarUsuarioPayload,
  FiltroUsuarios,
  ResultadoImportacaoUsuarios,
  Usuario,
} from './usuario.models';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/usuarios';

  listar(filtro: FiltroUsuarios): Observable<PageResponse<Usuario>> {
    let params = new HttpParams()
      .set('page', filtro.page)
      .set('size', filtro.size);

    if (filtro.busca?.trim()) {
      params = params.set('busca', filtro.busca.trim());
    }
    if (filtro.perfil) {
      params = params.set('perfil', filtro.perfil);
    }
    if (filtro.status) {
      params = params.set('status', filtro.status);
    }

    return this.http.get<PageResponse<Usuario>>(this.baseUrl, { params });
  }

  buscarPorId(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.baseUrl}/${id}`);
  }

  criar(payload: CriarUsuarioPayload): Observable<Usuario> {
    return this.http.post<Usuario>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: AtualizarUsuarioPayload): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.baseUrl}/${id}`, payload);
  }

  alterarStatus(id: number, statusConta: StatusConta): Observable<Usuario> {
    return this.http.patch<Usuario>(`${this.baseUrl}/${id}/status`, { statusConta });
  }

  importarLote(file: File): Observable<ResultadoImportacaoUsuarios> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<ResultadoImportacaoUsuarios>(`${this.baseUrl}/importacao`, formData);
  }
}
