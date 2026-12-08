export type StatusLaboratorio = 'ATIVO' | 'INATIVO';

export type TipoVinculoDocente =
  | 'RESPONSAVEL_DIRETO'
  | 'DISCIPLINA'
  | 'SOLICITACAO_TEMPORARIA';

export interface Laboratorio {
  id: number;
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  curso: string | null;
  capacidadeAlunos: number | null;
  statusLaboratorio: StatusLaboratorio;
  previsaoRetorno: string | null;
  vinculadoAoDocente?: boolean;
  dataCadastro?: string;
  atualizadoEm?: string;
}

export interface CriarLaboratorioPayload {
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  curso?: string | null;
  capacidadeAlunos?: number | null;
  statusLaboratorio?: StatusLaboratorio;
  previsaoRetorno?: string | null;
}

export interface AtualizarLaboratorioPayload {
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  curso?: string | null;
  capacidadeAlunos?: number | null;
}

export interface AlterarStatusLaboratorioPayload {
  statusLaboratorio: StatusLaboratorio;
  previsaoRetorno?: string | null;
}

export interface DocenteOption {
  id: number;
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
}

export interface VinculoDocente {
  id: number;
  idDocente: number;
  nomeDocente: string;
  matriculaDocente?: string;
  emailDocente?: string;
  idLaboratorio: number;
  idDisciplina: number | null;
  nomeDisciplina?: string | null;
  tipoVinculo: TipoVinculoDocente;
  ativo: boolean;
  dataInicioAcesso: string | null;
  dataFimAcesso: string | null;
  dataVinculo: string;
}

export interface CriarVinculoDocentePayload {
  idDocente: number;
  tipoVinculo: TipoVinculoDocente;
  dataInicioAcesso?: string | null;
  dataFimAcesso?: string | null;
}

export interface Disciplina {
  id: number;
  codigo: string;
  nome: string;
  periodoLetivo: string;
  idDocente: number;
  nomeDocente?: string;
  idLaboratorio: number;
  nomeLaboratorio?: string;
  ativo: boolean;
  dataCadastro?: string;
}

export interface CriarDisciplinaPayload {
  codigo: string;
  nome: string;
  periodoLetivo: string;
  idDocente: number;
  idLaboratorio: number;
}

export interface FiltroLaboratorios {
  busca?: string;
  bloco?: string;
  curso?: string;
  status?: StatusLaboratorio | '';
  page: number;
  size: number;
}
