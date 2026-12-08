export type PerfilAcesso = 'ADMINISTRADOR' | 'DOCENTE' | 'TECNICO' | 'ALUNO';

export type StatusConta = 'ATIVO' | 'INATIVO';

export interface UsuarioAutenticado {
  id: number;
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
  perfilAcesso: PerfilAcesso;
  statusConta: StatusConta;
}

export interface LoginRequest {
  login: string;
  senha: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  usuario: UsuarioAutenticado;
}

export interface AlterarSenhaRequest {
  senhaAtual: string;
  novaSenha: string;
}
