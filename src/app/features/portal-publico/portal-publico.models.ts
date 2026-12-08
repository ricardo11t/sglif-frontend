export type EstadoOperacionalLaboratorio = 'OPERACIONAL' | 'MANUTENCAO_PARCIAL' | 'INTERDITADO';

export type StatusCadastroLaboratorio = 'ATIVO' | 'INATIVO';

export interface LaboratorioPublicoResumo {
  id: number;
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  curso: string | null;
  capacidadeAlunos: number | null;
  statusCadastro: StatusCadastroLaboratorio | string;
  estadoOperacional: EstadoOperacionalLaboratorio;
  previsaoRetorno: string | null;
  mensagemIndisponibilidade: string | null;
  equipamentosTotais: number;
  equipamentosOperacionais: number;
  equipamentosComDefeito: number;
  equipamentosEmManutencao: number;
  chamadosManutencaoAbertos: number;
}

export interface EquipamentoCategoriaResumo {
  categoria: string;
  quantidadeTotal: number;
  quantidadeOperacional: number;
  quantidadeComDefeito: number;
  quantidadeEmManutencao: number;
}

export interface LaboratorioPublicoDetalhe extends LaboratorioPublicoResumo {
  categoriasEquipamentos: EquipamentoCategoriaResumo[];
}

export interface PortalPublicoFiltros {
  blocos: string[];
  cursos: string[];
}

export interface FiltroPortalPublico {
  bloco?: string;
  curso?: string;
  estadoOperacional?: EstadoOperacionalLaboratorio | '';
  busca?: string;
  page: number;
  size: number;
}

export interface BlocoGrupoLaboratorios {
  bloco: string;
  laboratorios: LaboratorioPublicoResumo[];
  operacionais: number;
  manutencaoParcial: number;
  interditados: number;
}

export const ESTADO_OPERACIONAL_LABELS: Record<EstadoOperacionalLaboratorio, string> = {
  OPERACIONAL: 'Operacional',
  MANUTENCAO_PARCIAL: 'Manutenção Parcial',
  INTERDITADO: 'Interditado',
};

export function formatEstadoOperacionalLabel(estado: EstadoOperacionalLaboratorio): string {
  return ESTADO_OPERACIONAL_LABELS[estado] ?? estado;
}

export function calcularPercentualOperacional(operacionais: number, totais: number): number {
  if (totais <= 0) {
    return 0;
  }
  const percentual = Math.round((operacionais / totais) * 100);
  return Math.max(0, Math.min(100, percentual));
}
