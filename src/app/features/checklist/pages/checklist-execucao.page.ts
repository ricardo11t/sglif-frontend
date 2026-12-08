import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { PageResponse, extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import {
  ChecklistDetalhe,
  ChecklistRegistradoResponse,
  ChecklistResumo,
  GeracaoChamadosChecklistResponse,
  ItemAfericaoLaboratorio,
  ItemAvaliacaoState,
  LaboratorioOption,
} from '../checklist.models';
import { ChecklistService } from '../checklist.service';
import { ChecklistFalhasDialogComponent } from '../components/checklist-falhas-dialog.component';
import { ChecklistItemCardComponent } from '../components/checklist-item-card.component';

@Component({
  selector: 'app-checklist-execucao-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    StatusBadgeComponent,
    PaginationComponent,
    ChecklistItemCardComponent,
    ChecklistFalhasDialogComponent,
  ],
  template: `
    <div class="space-y-5 pb-28 sm:pb-8">
      <div>
        <h1 class="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Checklist Funcional de Ativos (UC05)
        </h1>
        <p class="mt-1 text-xs text-slate-600 sm:text-sm">
          Aferição mobile-first em até 3 toques por equipamento (RNF-03) com abertura automática
          opcional de chamados corretivos (SD-06).
        </p>
      </div>

      <div class="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          class="min-h-11 border-b-2 px-4 py-2 text-sm font-semibold transition"
          [class]="
            activeTab() === 'EXECUCAO'
              ? 'border-ifce-700 text-ifce-800'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          "
          (click)="switchTab('EXECUCAO')"
        >
          Nova Vistoria
        </button>

        <button
          type="button"
          class="min-h-11 border-b-2 px-4 py-2 text-sm font-semibold transition"
          [class]="
            activeTab() === 'HISTORICO'
              ? 'border-ifce-700 text-ifce-800'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          "
          (click)="switchTab('HISTORICO')"
        >
          Histórico de Checklists
        </button>
      </div>

      @if (activeTab() === 'EXECUCAO') {
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <label for="chk-lab-select" class="block text-xs font-semibold uppercase text-slate-500">
            Laboratório a Vistoriar
          </label>
          <select
            id="chk-lab-select"
            [value]="selectedLabId()"
            (change)="onSelectLab($event)"
            class="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
          >
            <option value="">Selecione um laboratório ativo...</option>
            @for (lab of laboratorios(); track lab.id) {
              <option [value]="lab.id">
                {{ lab.nomeIdentificacao }} ({{ lab.bloco }} • Sala {{ lab.sala }})
              </option>
            }
          </select>

          @if (selectedLabId() && itensAvaliaveis().length > 0) {
            <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs text-slate-600">
                Toque diretamente no estado de cada ativo avaliável (1 toque = avaliado).
              </p>
              @if (itensPendentesCount() > 0) {
                <button
                  type="button"
                  class="min-h-10 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                  (click)="marcarRestantesComoOperacional()"
                >
                  Marcar restantes ({{ itensPendentesCount() }}) como Operacional
                </button>
              }
            </div>
          }
        </section>

        @if (loadingItens()) {
          <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Carregando equipamentos do laboratório...
          </div>
        } @else if (itensError()) {
          <div
            class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            role="alert"
          >
            {{ itensError() }}
          </div>
        } @else if (selectedLabId() && itens().length === 0) {
          <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            Este laboratório não possui equipamentos ativos cadastrados no inventário.
          </div>
        } @else if (selectedLabId()) {
          @if (itensAvaliaveis().length > 0) {
            <section class="space-y-3" aria-label="Equipamentos para aferição">
              @for (item of itensAvaliaveis(); track item.idEquipamento) {
                <app-checklist-item-card
                  [item]="item"
                  [avaliacao]="avaliacaoDe(item.idEquipamento)"
                  (avaliacaoChange)="onAvaliacaoChange($event)"
                />
              }
            </section>
          }

          @if (itensBloqueados().length > 0) {
            <section class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <button
                type="button"
                class="flex w-full items-center justify-between text-left text-xs font-semibold text-slate-700"
                (click)="mostrarBloqueados.set(!mostrarBloqueados())"
              >
                <span>
                  Ativos indisponíveis para aferição ({{ itensBloqueados().length }}) — Somente
                  leitura
                </span>
                <span>{{ mostrarBloqueados() ? 'Ocultar' : 'Mostrar' }}</span>
              </button>

              @if (mostrarBloqueados()) {
                <div class="mt-3 space-y-2.5">
                  @for (item of itensBloqueados(); track item.idEquipamento) {
                    <app-checklist-item-card [item]="item" />
                  }
                </div>
              }
            </section>
          }

          @if (itensAvaliaveis().length > 0) {
            <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <label for="chk-obs-gerais" class="block text-xs font-semibold uppercase text-slate-500">
                Observações Gerais da Vistoria (opcional)
              </label>
              <textarea
                id="chk-obs-gerais"
                rows="2"
                [value]="observacoesGerais()"
                (input)="observacoesGerais.set(asTextareaValue($event))"
                placeholder="Ex.: Condições gerais de climatização, bancadas ou energia elétrica..."
                class="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              ></textarea>
            </section>

            <!-- Barra fixa inferior para operação rápida em smartphones 360px-430px -->
            <div
              class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-xs sm:static sm:rounded-2xl sm:border sm:shadow-xs"
            >
              <div class="mx-auto flex max-w-7xl items-center justify-between gap-3">
                <div class="text-xs leading-tight sm:text-sm">
                  <p class="font-semibold text-slate-900">
                    Avaliados: {{ avaliadosCount() }} / {{ itensAvaliaveis().length }}
                  </p>
                  <p class="text-slate-600">
                    Defeitos:
                    <strong [class]="defeitosCount() > 0 ? 'text-rose-700' : 'text-slate-800'">
                      {{ defeitosCount() }}
                    </strong>
                  </p>
                </div>

                <button
                  type="button"
                  class="min-h-12 shrink-0 rounded-xl bg-ifce-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="avaliadosCount() === 0 || submitting()"
                  (click)="onFinalizarChecklist()"
                >
                  @if (submitting()) {
                    Salvando...
                  } @else {
                    Finalizar Checklist
                  }
                </button>
              </div>
            </div>
          }
        }
      } @else {
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex-1">
              <label
                for="chk-hist-lab"
                class="block text-xs font-semibold uppercase text-slate-500"
              >
                Filtrar histórico por laboratório
              </label>
              <select
                id="chk-hist-lab"
                [value]="histLabFiltro()"
                (change)="onHistLabChange($event)"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none sm:max-w-sm"
              >
                <option value="">Todos os laboratórios</option>
                @for (lab of laboratorios(); track lab.id) {
                  <option [value]="lab.id">
                    {{ lab.nomeIdentificacao }} ({{ lab.bloco }} • Sala {{ lab.sala }})
                  </option>
                }
              </select>
            </div>
          </div>
        </section>

        @if (loadingHistorico()) {
          <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Carregando histórico de checklists...
          </div>
        } @else if (historico().length === 0) {
          <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            Nenhum checklist registrado até o momento.
          </div>
        } @else {
          <div class="space-y-3">
            @for (chk of historico(); track chk.id) {
              <article class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p class="text-sm font-bold text-slate-900">
                      Checklist #{{ chk.id }} — {{ chk.laboratorioNome }}
                    </p>
                    <p class="text-xs text-slate-600">
                      {{ chk.laboratorioBloco }} • Sala {{ chk.laboratorioSala }} • Responsável:
                      <strong>{{ chk.responsavelNome }}</strong> •
                      {{ chk.dataHoraChecklist | date: 'dd/MM/yyyy HH:mm' }}
                    </p>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                      Op: {{ chk.totalOperacionais }}
                    </span>
                    <span class="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-800">
                      Def: {{ chk.totalDefeitos }}
                    </span>
                    <span class="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                      Aus: {{ chk.totalAusentes }}
                    </span>
                    <button
                      type="button"
                      class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                      (click)="verDetalheHistorico(chk.id)"
                    >
                      {{ detalheHistorico()?.id === chk.id ? 'Ocultar Itens' : 'Ver Itens' }}
                    </button>
                  </div>
                </div>

                @if (detalheHistorico(); as det) {
                  @if (det.id === chk.id) {
                    <div class="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                      @if (det.observacoesGerais) {
                        <p class="text-xs text-slate-600">
                          <strong>Obs.:</strong> {{ det.observacoesGerais }}
                        </p>
                      }
                      @for (it of det.itens; track it.id) {
                        <div class="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                          <div class="min-w-0">
                            <p class="truncate font-semibold text-slate-900">
                              {{ it.categoriaEquipamento }} —
                              <span class="font-mono">{{ it.numeroPatrimonio || it.tagInterna }}</span>
                            </p>
                            @if (it.observacaoTecnica) {
                              <p class="truncate text-slate-600">{{ it.observacaoTecnica }}</p>
                            }
                          </div>
                          <app-status-badge [status]="it.statusAvaliado" />
                        </div>
                      }
                    </div>
                  }
                }
              </article>
            }
          </div>

          <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <app-pagination
              [page]="historicoPageData().page"
              [size]="historicoPageData().size"
              [totalElements]="historicoPageData().totalElements"
              [totalPages]="historicoPageData().totalPages"
              (pageChange)="onHistPageChange($event)"
            />
          </div>
        }
      }
    </div>

    <app-checklist-falhas-dialog
      [open]="falhasDialogOpen()"
      [mensagemPopUp]="ultimoChecklistRegistrado()?.mensagemPopUpFalhas ?? null"
      [loading]="gerandoChamados()"
      [errorMessage]="gerarChamadosError()"
      [resultadoGeracao]="resultadoGeracao()"
      (confirmar)="onConfirmarGeracaoChamados()"
      (recusar)="fecharDialogFalhasSemGerar()"
      (fecharResumo)="fecharDialogFalhasAposGerar()"
    />
  `,
})
export class ChecklistExecucaoPage implements OnInit {
  private readonly checklistService = inject(ChecklistService);
  private readonly toastService = inject(ToastService);

  protected readonly activeTab = signal<'EXECUCAO' | 'HISTORICO'>('EXECUCAO');
  protected readonly laboratorios = signal<readonly LaboratorioOption[]>([]);
  protected readonly selectedLabId = signal('');

  protected readonly loadingItens = signal(false);
  protected readonly itensError = signal<string | null>(null);
  protected readonly itens = signal<readonly ItemAfericaoLaboratorio[]>([]);
  protected readonly mostrarBloqueados = signal(false);
  protected readonly observacoesGerais = signal('');
  protected readonly avaliacoes = signal<Record<number, ItemAvaliacaoState>>({});
  protected readonly submitting = signal(false);

  // Diálogo UC05-E1
  protected readonly falhasDialogOpen = signal(false);
  protected readonly ultimoChecklistRegistrado = signal<ChecklistRegistradoResponse | null>(null);
  protected readonly gerandoChamados = signal(false);
  protected readonly gerarChamadosError = signal<string | null>(null);
  protected readonly resultadoGeracao = signal<GeracaoChamadosChecklistResponse | null>(null);

  // Histórico
  protected readonly histLabFiltro = signal('');
  protected readonly histPage = signal(0);
  protected readonly loadingHistorico = signal(false);
  protected readonly historicoPageData = signal<PageResponse<ChecklistResumo>>({
    content: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  protected readonly historico = computed(() => this.historicoPageData().content);
  protected readonly detalheHistorico = signal<ChecklistDetalhe | null>(null);

  protected readonly itensAvaliaveis = computed(() =>
    this.itens().filter((item) => item.avaliavel),
  );
  protected readonly itensBloqueados = computed(() =>
    this.itens().filter((item) => !item.avaliavel),
  );

  protected readonly avaliadosCount = computed(() => {
    const map = this.avaliacoes();
    return this.itensAvaliaveis().filter((item) => map[item.idEquipamento]?.statusAvaliado != null)
      .length;
  });

  protected readonly itensPendentesCount = computed(
    () => this.itensAvaliaveis().length - this.avaliadosCount(),
  );

  protected readonly defeitosCount = computed(() => {
    const map = this.avaliacoes();
    return this.itensAvaliaveis().filter(
      (item) => map[item.idEquipamento]?.statusAvaliado === 'COM_DEFEITO',
    ).length;
  });

  ngOnInit(): void {
    this.checklistService.listarLaboratoriosAtivos().subscribe({
      next: (labs) => this.laboratorios.set(labs),
      error: () => this.laboratorios.set([]),
    });
  }

  protected switchTab(tab: 'EXECUCAO' | 'HISTORICO'): void {
    this.activeTab.set(tab);
    if (tab === 'HISTORICO') {
      this.loadHistorico();
    }
  }

  protected onSelectLab(event: Event): void {
    const labId = (event.target as HTMLSelectElement).value;
    this.selectedLabId.set(labId);
    this.avaliacoes.set({});
    this.observacoesGerais.set('');
    this.itens.set([]);
    this.itensError.set(null);
    if (!labId) {
      return;
    }

    this.loadingItens.set(true);
    this.checklistService.listarItensParaAfericao(Number(labId)).subscribe({
      next: (lista) => {
        this.itens.set(lista);
        this.loadingItens.set(false);
      },
      error: (err) => {
        this.loadingItens.set(false);
        this.itensError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected avaliacaoDe(idEquipamento: number): ItemAvaliacaoState | null {
    return this.avaliacoes()[idEquipamento] ?? null;
  }

  protected onAvaliacaoChange(state: ItemAvaliacaoState): void {
    this.avaliacoes.update((prev) => ({
      ...prev,
      [state.idEquipamento]: state,
    }));
  }

  protected marcarRestantesComoOperacional(): void {
    this.avaliacoes.update((prev) => {
      const next = { ...prev };
      for (const item of this.itensAvaliaveis()) {
        if (!next[item.idEquipamento]?.statusAvaliado) {
          next[item.idEquipamento] = {
            idEquipamento: item.idEquipamento,
            statusAvaliado: 'OPERACIONAL',
            observacaoTecnica: '',
          };
        }
      }
      return next;
    });
  }

  protected onFinalizarChecklist(): void {
    const labId = Number(this.selectedLabId());
    if (!labId) {
      return;
    }

    const currentMap = this.avaliacoes();
    const itensPayload = this.itensAvaliaveis()
      .map((item) => currentMap[item.idEquipamento])
      .filter((st): st is ItemAvaliacaoState => Boolean(st?.statusAvaliado))
      .map((st) => ({
        idEquipamento: st.idEquipamento,
        statusAvaliado: st.statusAvaliado!,
        observacaoTecnica: st.observacaoTecnica.trim() || null,
      }));

    if (itensPayload.length === 0) {
      return;
    }

    this.submitting.set(true);
    this.checklistService
      .registrarChecklist({
        idLaboratorio: labId,
        observacoesGerais: this.observacoesGerais().trim() || null,
        itens: itensPayload,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.toastService.success('Checklist de aferição registrado com sucesso!');
          if (res.quantidadeFalhas > 0 && res.mensagemPopUpFalhas) {
            this.ultimoChecklistRegistrado.set(res);
            this.resultadoGeracao.set(null);
            this.gerarChamadosError.set(null);
            this.falhasDialogOpen.set(true);
          } else {
            this.resetExecucaoAposConclusao();
          }
        },
        error: (err) => {
          this.submitting.set(false);
          this.toastService.error(extractProblemDetail(err).detail);
        },
      });
  }

  protected onConfirmarGeracaoChamados(): void {
    const chkId = this.ultimoChecklistRegistrado()?.checklist.id;
    if (!chkId) {
      return;
    }

    this.gerandoChamados.set(true);
    this.gerarChamadosError.set(null);

    this.checklistService.gerarChamados(chkId).subscribe({
      next: (resultado) => {
        this.gerandoChamados.set(false);
        this.resultadoGeracao.set(resultado);
        if (resultado.chamadosCriados.length > 0) {
          this.toastService.success(
            `${resultado.chamadosCriados.length} chamado(s) de manutenção abertos automaticamente.`,
          );
        }
      },
      error: (err) => {
        this.gerandoChamados.set(false);
        this.gerarChamadosError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected fecharDialogFalhasSemGerar(): void {
    if (this.gerandoChamados()) {
      return;
    }
    this.falhasDialogOpen.set(false);
    this.resetExecucaoAposConclusao();
  }

  protected fecharDialogFalhasAposGerar(): void {
    this.falhasDialogOpen.set(false);
    this.resetExecucaoAposGerar();
  }

  private resetExecucaoAposGerar(): void {
    this.resetExecucaoAposConclusao();
  }

  private resetExecucaoAposConclusao(): void {
    const labId = this.selectedLabId();
    this.avaliacoes.set({});
    this.observacoesGerais.set('');
    this.ultimoChecklistRegistrado.set(null);
    this.resultadoGeracao.set(null);
    if (labId) {
      this.loadingItens.set(true);
      this.checklistService.listarItensParaAfericao(Number(labId)).subscribe({
        next: (lista) => {
          this.itens.set(lista);
          this.loadingItens.set(false);
        },
        error: () => this.loadingItens.set(false),
      });
    }
  }

  protected loadHistorico(): void {
    this.loadingHistorico.set(true);
    const labId = this.histLabFiltro() ? Number(this.histLabFiltro()) : null;
    this.checklistService.listarHistorico(labId, this.histPage(), 10).subscribe({
      next: (res) => {
        this.historicoPageData.set(res);
        this.loadingHistorico.set(false);
      },
      error: () => this.loadingHistorico.set(false),
    });
  }

  protected onHistLabChange(event: Event): void {
    this.histLabFiltro.set((event.target as HTMLSelectElement).value);
    this.histPage.set(0);
    this.detalheHistorico.set(null);
    this.loadHistorico();
  }

  protected onHistPageChange(page: number): void {
    this.histPage.set(page);
    this.detalheHistorico.set(null);
    this.loadHistorico();
  }

  protected verDetalheHistorico(checklistId: number): void {
    if (this.detalheHistorico()?.id === checklistId) {
      this.detalheHistorico.set(null);
      return;
    }
    this.checklistService.buscarDetalhe(checklistId).subscribe({
      next: (det) => this.detalheHistorico.set(det),
      error: (err) => this.toastService.error(extractProblemDetail(err).detail),
    });
  }

  protected asTextareaValue(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }
}
