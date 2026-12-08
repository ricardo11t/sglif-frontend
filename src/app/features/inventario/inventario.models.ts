export type StatusOperacionalEquipamento =
  | 'OPERACIONAL'
  | 'COM_DEFEITO'
  | 'EM_MANUTENCAO'
  | 'EM_TRANSFERENCIA'
  | 'INATIVO';

export type StatusChamadoMovimentacao =
  | 'ABERTO'
  | 'EM_ATENDIMENTO'
  | 'CONCLUIDO'
  | 'CANCELADO';

export interface LaboratorioOption {
  id: number;
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  statusLaboratorio: 'ATIVO' | 'INATIVO';
}

export interface Equipamento {
  id: number;
  idLaboratorio: number;
  laboratorioNome: string;
  laboratorioBloco: string;
  laboratorioSala: string;
  numeroPatrimonio: string | null;
  tagInterna: string | null;
  categoria: string;
  fabricanteModelo: string | null;
  statusOperacional: StatusOperacionalEquipamento;
  possuiOrdemServicoAberta: boolean;
  idChamadoMovimentacaoAtiva: number | null;
  protocoloMovimentacaoAtiva: string | null;
  dataCadastro: string;
  atualizadoEm: string;
  excluidoEm: string | null;
}

export interface CriarEquipamentoPayload {
  idLaboratorio: number;
  numeroPatrimonio: string | null;
  categoria: string;
  fabricanteModelo: string | null;
}

export interface AtualizarEquipamentoPayload {
  numeroPatrimonio: string | null;
  categoria: string;
  fabricanteModelo: string | null;
}

export interface Movimentacao {
  idChamado: number;
  protocolo: string;
  statusChamado: StatusChamadoMovimentacao;
  idEquipamento: number;
  numeroPatrimonio: string | null;
  tagInterna: string | null;
  categoriaEquipamento: string;
  idLabOrigem: number;
  labOrigemNome: string;
  labOrigemBloco: string;
  labOrigemSala: string;
  idLabDestino: number;
  labDestinoNome: string;
  labDestinoBloco: string;
  labDestinoSala: string;
  idSolicitante: number;
  solicitanteNome: string;
  justificativa: string;
  motivoCancelamento: string | null;
  dataAbertura: string;
  dataFechamento: string | null;
  atualizadoEm: string;
}

export interface SolicitarMovimentacaoPayload {
  idEquipamento: number;
  idLaboratorioDestino: number;
  justificativa: string;
}

export interface FiltroEquipamentos {
  laboratorioId?: number | null;
  statusOperacional?: StatusOperacionalEquipamento | '';
  categoria?: string;
  busca?: string;
  incluirInativos?: boolean;
  page: number;
  size: number;
}

export interface FiltroMovimentacoes {
  statusChamado?: StatusChamadoMovimentacao | '';
  laboratorioOrigemId?: number | null;
  laboratorioDestinoId?: number | null;
  equipamentoId?: number | null;
  page: number;
  size: number;
}
