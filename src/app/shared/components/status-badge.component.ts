import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface BadgeStyle {
  label: string;
  classes: string;
}

const BADGE_MAP: Record<string, BadgeStyle> = {
  ATIVO: {
    label: 'Ativo',
    classes: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  INATIVO: {
    label: 'Inativo',
    classes: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  },
  ADMINISTRADOR: {
    label: 'Administrador',
    classes: 'bg-ifce-50 text-ifce-800 ring-ifce-700/20',
  },
  DOCENTE: {
    label: 'Docente',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  TECNICO: {
    label: 'Técnico',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  ALUNO: {
    label: 'Aluno',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  INSERT: {
    label: 'Criação',
    classes: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  UPDATE: {
    label: 'Atualização',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  SOFT_DELETE: {
    label: 'Inativação/Revogação',
    classes: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  },
  LOGIN: {
    label: 'Login',
    classes: 'bg-ifce-50 text-ifce-800 ring-ifce-700/20',
  },
  LOGOUT: {
    label: 'Logout',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  IMPORT_BATCH: {
    label: 'Importação Lote',
    classes: 'bg-indigo-50 text-indigo-800 ring-indigo-600/20',
  },
  RESPONSAVEL_DIRETO: {
    label: 'Responsável Direto',
    classes: 'bg-ifce-50 text-ifce-800 ring-ifce-700/20',
  },
  DISCIPLINA: {
    label: 'Disciplina (RF-03)',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  SOLICITACAO_TEMPORARIA: {
    label: 'Acesso Temporário',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  OPERACIONAL: {
    label: 'Operacional',
    classes: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  MANUTENCAO_PARCIAL: {
    label: 'Manutenção Parcial',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  INTERDITADO: {
    label: 'Interditado',
    classes: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  },
  COM_DEFEITO: {
    label: 'Com Defeito',
    classes: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  },
  EM_MANUTENCAO: {
    label: 'Em Manutenção',
    classes: 'bg-orange-50 text-orange-800 ring-orange-600/20',
  },
  EM_TRANSFERENCIA: {
    label: 'Em Transferência',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  AUSENTE: {
    label: 'Ausente',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  ABERTO: {
    label: 'Aberto',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  EM_ATENDIMENTO: {
    label: 'Em Atendimento',
    classes: 'bg-indigo-50 text-indigo-800 ring-indigo-600/20',
  },
  AGUARDANDO_INFORMACAO: {
    label: 'Aguardando Info',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  CONCLUIDO: {
    label: 'Concluído',
    classes: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  CANCELADO: {
    label: 'Cancelado',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  PENDENTE: {
    label: 'Pendente',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  APROVADA: {
    label: 'Aprovada',
    classes: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  INDEFERIDA: {
    label: 'Indeferida',
    classes: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  },
  CANCELADA: {
    label: 'Cancelada',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  MOVIMENTACAO: {
    label: 'Movimentação',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  MANUTENCAO: {
    label: 'Manutenção',
    classes: 'bg-orange-50 text-orange-800 ring-orange-600/20',
  },
  SOLICITACAO_ACESSO: {
    label: 'Acesso Extra',
    classes: 'bg-indigo-50 text-indigo-800 ring-indigo-600/20',
  },
  BAIXA: {
    label: 'Baixa',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  MEDIA: {
    label: 'Média',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  ALTA: {
    label: 'Alta',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  CRITICA: {
    label: 'Crítica',
    classes: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  },
  EM_REPARO: {
    label: 'Em Reparo',
    classes: 'bg-indigo-50 text-indigo-800 ring-indigo-600/20',
  },
  AGUARDANDO_PECA: {
    label: 'Aguardando Peça',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  FINALIZADO: {
    label: 'Finalizado',
    classes: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  HARDWARE: {
    label: 'Hardware',
    classes: 'bg-slate-100 text-slate-800 ring-slate-500/20',
  },
  SOFTWARE: {
    label: 'Software',
    classes: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  REDE_INTERNET: {
    label: 'Rede / Internet',
    classes: 'bg-indigo-50 text-indigo-800 ring-indigo-600/20',
  },
  ELETRICA_INFRA: {
    label: 'Elétrica / Infra',
    classes: 'bg-orange-50 text-orange-800 ring-orange-600/20',
  },
  OUTROS: {
    label: 'Outros',
    classes: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
      [class]="resolved().classes"
    >
      {{ resolved().label }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly label = input<string | null>(null);

  protected readonly resolved = computed<BadgeStyle>(() => {
    const key = this.status();
    const match = BADGE_MAP[key];
    return {
      label: this.label() ?? match?.label ?? key,
      classes: match?.classes ?? 'bg-slate-100 text-slate-700 ring-slate-500/20',
    };
  });
}
