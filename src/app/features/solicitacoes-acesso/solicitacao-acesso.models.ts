export type StatusSolicitacaoAcesso =
  'ABERTO' | 'EM_ATENDIMENTO' | 'AGUARDANDO_INFORMACAO' | 'CONCLUIDO' | 'CANCELADO';

export interface SolicitacaoAcessoItem {
  id: number;
  protocolo: string;
  statusChamado: StatusSolicitacaoAcesso;
  idSolicitante: number;
  solicitanteNome: string;
  solicitanteMatricula: string;
  solicitanteEmail: string;
  idLaboratorio: number;
  laboratorioNome: string;
  laboratorioBloco: string;
  laboratorioSala: string;
  periodoAcessoInicio: string;
  periodoAcessoFim: string;
  justificativa: string;
  motivoDecisao: string | null;
  dataAbertura: string;
  dataFechamento: string | null;
  atualizadoEm: string;
}

export interface LaboratorioOpcao {
  id: number;
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  statusLaboratorio: 'ATIVO' | 'INATIVO';
  vinculadoAoDocente?: boolean;
}

export interface FiltroSolicitacoesAcesso {
  status?: StatusSolicitacaoAcesso | '';
  laboratorioId?: number | null;
  busca?: string;
  page: number;
  size: number;
}

export interface CriarSolicitacaoAcessoRequest {
  idLaboratorio: number;
  periodoAcessoInicio: string;
  periodoAcessoFim: string;
  justificativa: string;
}

export interface IndeferirSolicitacaoAcessoRequest {
  motivo: string;
}

export interface CancelarSolicitacaoAcessoRequest {
  motivoCancelamento: string;
}

export const SOLICITACAO_STATUS_OPTIONS: ReadonlyArray<{
  value: StatusSolicitacaoAcesso;
  label: string;
}> = [
  { value: 'ABERTO', label: 'Pendente' },
  { value: 'EM_ATENDIMENTO', label: 'Em análise' },
  { value: 'AGUARDANDO_INFORMACAO', label: 'Aguardando Info' },
  { value: 'CONCLUIDO', label: 'Aprovada' },
  { value: 'CANCELADO', label: 'Indeferida / Cancelada' },
];
