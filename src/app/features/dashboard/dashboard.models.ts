import type { ChartConfiguration } from 'chart.js';

export type PeriodoDashboard =
  'SEMANAL' | 'MENSAL' | 'TRIMESTRAL' | 'ANUAL' | 'PERSONALIZADO' | 'TODOS';

export type TipoChamadoDashboard = 'MANUTENCAO' | 'MOVIMENTACAO' | 'SOLICITACAO_ACESSO';

export interface DashboardFiltroParams {
  periodo: PeriodoDashboard;
  dataInicio?: string;
  dataFim?: string;
  bloco?: string;
  categoriaEquipamento?: string;
  tipoChamado?: TipoChamadoDashboard | '';
}

export interface DashboardFiltrosResponse {
  blocos: string[];
  categoriasEquipamentos: string[];
}

export interface ItemContagemItem {
  chave: string;
  quantidade: number;
}

export interface BlocoDesempenhoItem {
  bloco: string;
  totalChamados: number;
  abertos: number;
  concluidos: number;
  tmaMedioHoras: number;
  mttrMedioHoras: number;
}

export interface SerieTemporalItem {
  data: string;
  abertos: number;
  concluidos: number;
}

export interface DashboardMetricasResponse {
  semDados: boolean;
  mensagemEstadoVazio: string | null;
  totalChamados: number;
  chamadosAbertos: number;
  chamadosEmAtendimento: number;
  chamadosAguardandoInformacao: number;
  chamadosConcluidos: number;
  chamadosCancelados: number;
  tmaMedioHoras: number;
  tmaMedioSegundos: number;
  tempoTriagemMedioMinutos: number;
  tempoTriagemMedioSegundos: number;
  mttrMedioHoras: number;
  mttrMedioSegundos: number;
  tempoPausadoMedioHoras: number;
  osFinalizadasCount: number;
  chamadosConcluidosCount: number;
  porStatus: ItemContagemItem[];
  porPrioridade: ItemContagemItem[];
  porCategoriaProblema: ItemContagemItem[];
  porBloco: BlocoDesempenhoItem[];
  serieTemporal: SerieTemporalItem[];
}

export type DashboardChartConfig =
  | ChartConfiguration<'bar', number[], string>
  | ChartConfiguration<'line', number[], string>
  | ChartConfiguration<'doughnut', number[], string>;

export interface DashboardSelectOption<T extends string> {
  value: T;
  label: string;
}

export const PERIODO_OPTIONS: ReadonlyArray<DashboardSelectOption<PeriodoDashboard>> = [
  { value: 'SEMANAL', label: 'Últimos 7 dias' },
  { value: 'MENSAL', label: 'Últimos 30 dias' },
  { value: 'TRIMESTRAL', label: 'Últimos 90 dias' },
  { value: 'ANUAL', label: 'Últimos 365 dias' },
  { value: 'PERSONALIZADO', label: 'Período personalizado' },
  { value: 'TODOS', label: 'Todo o histórico' },
];

export const TIPO_CHAMADO_OPTIONS: ReadonlyArray<DashboardSelectOption<TipoChamadoDashboard>> = [
  { value: 'MANUTENCAO', label: 'Manutenção' },
  { value: 'MOVIMENTACAO', label: 'Movimentação' },
  { value: 'SOLICITACAO_ACESSO', label: 'Solicitação de Acesso' },
];

export const STATUS_CHAMADO_LABELS: Record<string, string> = {
  ABERTO: 'Aberto',
  EM_ATENDIMENTO: 'Em atendimento',
  AGUARDANDO_INFORMACAO: 'Aguardando informação',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
};

export const PRIORIDADE_LABELS: Record<string, string> = {
  CRITICA: 'Crítica',
  ALTA: 'Alta',
  MEDIA: 'Média',
  BAIXA: 'Baixa',
};

export const CATEGORIA_PROBLEMA_LABELS: Record<string, string> = {
  HARDWARE: 'Hardware',
  SOFTWARE: 'Software',
  REDE_INTERNET: 'Rede / Internet',
  ELETRICA_INFRA: 'Elétrica / Infraestrutura',
  OUTROS: 'Outros',
};

export function resolveDashboardLabel(labels: Record<string, string>, chave: string): string {
  return Object.prototype.hasOwnProperty.call(labels, chave) ? labels[chave] : chave;
}

const decimalFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat('pt-BR');

export function formatarInteiro(valor: number): string {
  const seguro = Number.isFinite(valor) ? valor : 0;
  return integerFormatter.format(seguro);
}

export function formatarHoras(valor: number): string {
  const seguro = Number.isFinite(valor) ? valor : 0;
  return `${decimalFormatter.format(seguro)} h`;
}

export function formatarMinutos(valor: number): string {
  const seguro = Number.isFinite(valor) ? valor : 0;
  return `${decimalFormatter.format(seguro)} min`;
}

export function formatarDataCurta(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  return `${match[3]}/${match[2]}`;
}
