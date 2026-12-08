import { PerfilAcesso, StatusConta } from '../../core/auth/auth.models';

export interface Usuario {
  id: number;
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
  perfilAcesso: PerfilAcesso;
  statusConta: StatusConta;
  dataCadastro: string;
  atualizadoEm: string;
}

export interface CriarUsuarioPayload {
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
  perfilAcesso: PerfilAcesso;
  senha: string;
}

export interface AtualizarUsuarioPayload {
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
  perfilAcesso: PerfilAcesso;
}

export interface AlterarStatusUsuarioPayload {
  statusConta: StatusConta;
}

export interface ResultadoImportacaoUsuarios {
  totalImportados: number;
  usuarios: Usuario[];
}

export interface FiltroUsuarios {
  busca?: string;
  perfil?: PerfilAcesso | '';
  status?: StatusConta | '';
  page: number;
  size: number;
}
