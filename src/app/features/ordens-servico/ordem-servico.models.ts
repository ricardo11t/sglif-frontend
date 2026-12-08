export type StatusReparo = 'EM_REPARO' | 'AGUARDANDO_PECA' | 'FINALIZADO';

export interface OrdemServicoPausa {
  id: number;
  idOs: number;
  motivo: string;
  inicioPausa: string;
  fimPausa: string | null;
  duracaoSegundos: number;
}

export interface BaixaPeca {
  id: number;
  idOs: number;
  idPeca: number | null;
  codigoSku: string | null;
  descricaoPeca: string;
  quantidade: number;
  dataBaixa: string;
}

export interface OrdemServicoResumo {
  id: number;
  idChamado: number;
  protocoloChamado: string;
  categoriaProblema: string;
  prioridadeChamado: string;
  statusChamado: string;
  idLaboratorio: number;
  laboratorioNome: string;
  laboratorioBloco: string;
  laboratorioSala: string;
  idEquipamento: number | null;
  equipamentoPatrimonio: string | null;
  equipamentoTagInterna: string | null;
  equipamentoCategoria: string | null;
  idTecnico: number;
  tecnicoNome: string;
  statusReparo: StatusReparo;
  dataInicio: string;
  pausaIniciadaEm: string | null;
  tempoPausadoSegundos: number;
  tempoBrutoSegundos: number;
  tempoPausadoTotalSegundos: number;
  tempoLiquidoReparoSegundos: number;
  dataFim: string | null;
  atualizadoEm: string;
}

export interface OrdemServicoDetalhe extends OrdemServicoResumo {
  descricaoChamado: string;
  equipamentoModelo: string | null;
  equipamentoStatusOperacional: string | null;
  solicitanteNome: string;
  docentePresenteNome: string | null;
  diagnosticoTecnico: string | null;
  pausas: OrdemServicoPausa[];
  baixasPeca: BaixaPeca[];
}

export interface PecaEstoque {
  id: number;
  codigoSku: string;
  nomeDescricao: string;
  categoria: string;
  quantidadeDisponivel: number;
  estoqueMinimo: number;
  estoqueCritico: boolean;
  ativo: boolean;
  dataCadastro: string;
  atualizadoEm: string;
  excluidoEm: string | null;
}

export interface FiltroOrdensServico {
  statusReparo?: StatusReparo | '';
  busca?: string;
  page: number;
  size: number;
}

export interface FiltroPecasEstoque {
  busca?: string;
  incluirInativas?: boolean;
  page: number;
  size: number;
}

export interface RegistrarBaixaPecaPayload {
  idPeca: number | null;
  descricaoPeca: string | null;
  quantidade: number;
}

export interface CriarPecaEstoquePayload {
  codigoSku: string;
  nomeDescricao: string;
  categoria: string;
  quantidadeDisponivel: number;
  estoqueMinimo: number;
}

export interface AtualizarPecaEstoquePayload {
  nomeDescricao: string;
  categoria: string;
  estoqueMinimo: number;
}

export function formatarDuracaoSegundos(totalSegundos: number): string {
  const safe = Math.max(0, Math.floor(totalSegundos));
  const horas = Math.floor(safe / 3600);
  const minutos = Math.floor((safe % 3600) / 60);
  const segundos = safe % 60;
  if (horas > 0) {
    return `${horas}h ${String(minutos).padStart(2, '0')}m ${String(segundos).padStart(2, '0')}s`;
  }
  if (minutos > 0) {
    return `${minutos}m ${String(segundos).padStart(2, '0')}s`;
  }
  return `${segundos}s`;
}
