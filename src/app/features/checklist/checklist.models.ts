export type StatusItemChecklist = 'OPERACIONAL' | 'COM_DEFEITO' | 'AUSENTE';

export type StatusOperacionalEquipamento =
  | 'OPERACIONAL'
  | 'COM_DEFEITO'
  | 'EM_MANUTENCAO'
  | 'EM_TRANSFERENCIA'
  | 'INATIVO';

export interface LaboratorioOption {
  id: number;
  nomeIdentificacao: string;
  bloco: string;
  sala: string;
  statusLaboratorio: 'ATIVO' | 'INATIVO';
}

export interface ItemAfericaoLaboratorio {
  idEquipamento: number;
  numeroPatrimonio: string | null;
  tagInterna: string | null;
  categoria: string;
  fabricanteModelo: string | null;
  statusOperacional: StatusOperacionalEquipamento;
  avaliavel: boolean;
  motivoBloqueio: string | null;
}

export interface ItemAvaliacaoState {
  idEquipamento: number;
  statusAvaliado: StatusItemChecklist | null;
  observacaoTecnica: string;
}

export interface RegistrarChecklistItemPayload {
  idEquipamento: number;
  statusAvaliado: StatusItemChecklist;
  observacaoTecnica: string | null;
}

export interface RegistrarChecklistPayload {
  idLaboratorio: number;
  observacoesGerais: string | null;
  itens: RegistrarChecklistItemPayload[];
}

export interface ChecklistItemDetalhe {
  id: number;
  idEquipamento: number;
  numeroPatrimonio: string | null;
  tagInterna: string | null;
  categoriaEquipamento: string;
  fabricanteModelo: string | null;
  statusAvaliado: StatusItemChecklist;
  observacaoTecnica: string | null;
}

export interface ChecklistResumo {
  id: number;
  idLaboratorio: number;
  laboratorioNome: string;
  laboratorioBloco: string;
  laboratorioSala: string;
  idResponsavel: number;
  responsavelNome: string;
  dataHoraChecklist: string;
  observacoesGerais: string | null;
  totalItens: number;
  totalOperacionais: number;
  totalDefeitos: number;
  totalAusentes: number;
}

export interface ChecklistDetalhe extends ChecklistResumo {
  itens: ChecklistItemDetalhe[];
}

export interface ChecklistRegistradoResponse {
  checklist: ChecklistDetalhe;
  quantidadeFalhas: number;
  mensagemPopUpFalhas: string | null;
  equipamentosComDefeitoIds: number[];
}

export interface ChamadoGeradoItem {
  idChamado: number;
  protocolo: string;
  idEquipamento: number;
  identificacaoEquipamento: string;
}

export interface GeracaoChamadosChecklistResponse {
  checklistId: number;
  chamadosCriados: ChamadoGeradoItem[];
  equipamentosIgnoradosJaAbertos: number[];
}
