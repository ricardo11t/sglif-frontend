export type TipoChamado = 'MANUTENCAO' | 'MOVIMENTACAO' | 'SOLICITACAO_ACESSO';

export type CategoriaProblema =
  | 'HARDWARE'
  | 'SOFTWARE'
  | 'REDE_INTERNET'
  | 'ELETRICA_INFRA'
  | 'OUTROS';

export type PrioridadeChamado = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export type StatusChamado =
  | 'ABERTO'
  | 'EM_ATENDIMENTO'
  | 'AGUARDANDO_INFORMACAO'
  | 'CONCLUIDO'
  | 'CANCELADO';

export type TipoInteracaoChamado =
  | 'SOLICITACAO_INFO'
  | 'RESPOSTA_SOLICITANTE'
  | 'COMENTARIO_INTERNO';

export interface ChamadoInteracao {
  id: number;
  idChamado: number;
  idAutor: number;
  autorNome: string;
  autorPerfil: string;
  tipoInteracao: TipoInteracaoChamado;
  mensagem: string;
  dataHora: string;
}

export interface ChamadoResumo {
  id: number;
  protocolo: string;
  tipoChamado: TipoChamado;
  categoriaProblema: CategoriaProblema;
  prioridade: PrioridadeChamado;
  statusChamado: StatusChamado;
  idLabOrigem: number;
  labOrigemNome: string;
  labOrigemBloco: string;
  labOrigemSala: string;
  idEquipamento: number | null;
  equipamentoPatrimonio: string | null;
  equipamentoTagInterna: string | null;
  equipamentoCategoria: string | null;
  idSolicitante: number;
  solicitanteNome: string;
  solicitantePerfil: string;
  idDocentePresente: number | null;
  docentePresenteNome: string | null;
  idTecnicoAtribuido: number | null;
  tecnicoAtribuidoNome: string | null;
  idOrdemServico: number | null;
  statusOrdemServico: string | null;
  dataAbertura: string;
  dataTriagem: string | null;
  dataFechamento: string | null;
  atualizadoEm: string;
}

export interface ChamadoDetalhe extends ChamadoResumo {
  idLabDestino: number | null;
  labDestinoNome: string | null;
  equipamentoModelo: string | null;
  descricaoJustificativa: string;
  motivoCancelamento: string | null;
  interacoes: ChamadoInteracao[];
}

export interface EquipamentoOpcaoChamado {
  idEquipamento: number;
  numeroPatrimonio: string | null;
  tagInterna: string | null;
  categoria: string;
  fabricanteModelo: string | null;
  statusOperacional: string;
  disponivelParaChamado: boolean;
  protocoloChamadoAtivo: string | null;
}

export interface LaboratorioChamadoOption {
  id: number;
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  statusLaboratorio: string;
}

export interface DocenteChamadoOption {
  id: number;
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
}

export interface TecnicoChamadoOption {
  id: number;
  nomeCompleto: string;
  matriculaSiape: string;
  emailInstitucional: string;
  perfilAcesso: string;
}

export interface FiltroChamados {
  statusChamado?: StatusChamado | '';
  tipoChamado?: TipoChamado | '';
  prioridade?: PrioridadeChamado | '';
  categoriaProblema?: CategoriaProblema | '';
  laboratorioId?: number | null;
  busca?: string;
  page: number;
  size: number;
}

export interface AbrirChamadoPayload {
  idLabOrigem: number;
  idEquipamento: number | null;
  idDocentePresente: number | null;
  categoriaProblema: CategoriaProblema;
  descricaoJustificativa: string;
}

export interface TriarChamadoPayload {
  categoriaProblema: CategoriaProblema;
  prioridade: PrioridadeChamado;
  idTecnicoAtribuido: number;
}

export interface OrdemServicoCriadaResumo {
  id: number;
}

export const CATEGORIA_PROBLEMA_OPTIONS: ReadonlyArray<{ value: CategoriaProblema; label: string }> = [
  { value: 'HARDWARE', label: 'Hardware / Periféricos' },
  { value: 'SOFTWARE', label: 'Software / Sistema Operacional' },
  { value: 'REDE_INTERNET', label: 'Rede / Internet' },
  { value: 'ELETRICA_INFRA', label: 'Elétrica / Infraestrutura' },
  { value: 'OUTROS', label: 'Outros' },
];

export const PRIORIDADE_OPTIONS: ReadonlyArray<{ value: PrioridadeChamado; label: string }> = [
  { value: 'BAIXA', label: 'Baixa' },
  { value: 'MEDIA', label: 'Média' },
  { value: 'ALTA', label: 'Alta' },
  { value: 'CRITICA', label: 'Crítica' },
];
