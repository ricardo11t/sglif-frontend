import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { HasRoleDirective } from '../../../shared/directives/has-role.directive';
import {
  PageResponse,
  ProblemViolation,
  extractProblemDetail,
} from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import {
  EquipamentoFormModalComponent,
  EquipamentoFormValue,
} from '../components/equipamento-form-modal.component';
import { MovimentacaoModalComponent } from '../components/movimentacao-modal.component';
import {
  CancelarMovimentacaoEvent,
  MovimentacoesPendentesPanelComponent,
} from '../components/movimentacoes-pendentes-panel.component';
import {
  Equipamento,
  LaboratorioOption,
  Movimentacao,
  SolicitarMovimentacaoPayload,
  StatusChamadoMovimentacao,
  StatusOperacionalEquipamento,
} from '../inventario.models';
import { InventarioService } from '../inventario.service';

@Component({
  selector: 'app-inventario-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    StatusBadgeComponent,
    PaginationComponent,
    ConfirmModalComponent,
    EquipamentoFormModalComponent,
    MovimentacaoModalComponent,
    MovimentacoesPendentesPanelComponent,
    HasRoleDirective,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Inventário e Movimentação de Ativos
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Gerencie equipamentos com patrimônio ou tag interna (RF-08), movimentações rastreadas
            (UC06) e baixa patrimonial lógica (RNF-04).
          </p>
        </div>

        <button
          *appHasRole="['ADMINISTRADOR', 'TECNICO']"
          type="button"
          class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800"
          (click)="openCreateModal()"
        >
          + Novo Equipamento
        </button>
      </div>

      <div class="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [class]="
            activeTab() === 'EQUIPAMENTOS'
              ? 'border-ifce-700 text-ifce-800'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          "
          (click)="switchTab('EQUIPAMENTOS')"
        >
          Equipamentos ({{ pageEquipamentos().totalElements }})
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [class]="
            activeTab() === 'MOVIMENTACOES'
              ? 'border-ifce-700 text-ifce-800'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          "
          (click)="switchTab('MOVIMENTACOES')"
        >
          Movimentações
          @if (pendentesCount() > 0) {
            <span
              class="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-800"
            >
              {{ pendentesCount() }}
            </span>
          }
        </button>
      </div>

      @if (activeTab() === 'EQUIPAMENTOS') {
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label for="eq-busca" class="block text-xs font-semibold uppercase text-slate-500">
                Buscar ativo
              </label>
              <input
                id="eq-busca"
                type="search"
                [value]="busca()"
                (input)="busca.set(asInputValue($event))"
                (keyup.enter)="applyEquipamentoFilters()"
                placeholder="Patrimônio, tag, categoria ou modelo..."
                class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              />
            </div>

            <div>
              <label for="eq-filtro-lab" class="block text-xs font-semibold uppercase text-slate-500">
                Laboratório
              </label>
              <select
                id="eq-filtro-lab"
                [value]="laboratorioFiltro()"
                (change)="onLabFiltroChange($event)"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              >
                <option value="">Todos os laboratórios</option>
                @for (lab of laboratorios(); track lab.id) {
                  <option [value]="lab.id">
                    {{ lab.nomeIdentificacao }} ({{ lab.bloco }} • Sala {{ lab.sala }})
                  </option>
                }
              </select>
            </div>

            <div>
              <label
                for="eq-filtro-status"
                class="block text-xs font-semibold uppercase text-slate-500"
              >
                Status Operacional
              </label>
              <select
                id="eq-filtro-status"
                [value]="statusFiltro()"
                (change)="onStatusFiltroChange($event)"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              >
                <option value="">Todos</option>
                <option value="OPERACIONAL">Operacional</option>
                <option value="COM_DEFEITO">Com Defeito</option>
                <option value="EM_MANUTENCAO">Em Manutenção</option>
                <option value="EM_TRANSFERENCIA">Em Transferência</option>
                <option value="INATIVO">Inativo (Baixado)</option>
              </select>
            </div>

            <div class="flex items-end pb-1.5">
              <label class="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  [checked]="incluirInativos()"
                  (change)="onIncluirInativosChange($event)"
                  class="h-4 w-4 rounded border-slate-300 text-ifce-700 focus:ring-ifce-700"
                />
                Incluir equipamentos baixados (INATIVO)
              </label>
            </div>
          </div>

          <div class="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              (click)="clearEquipamentoFilters()"
            >
              Limpar filtros
            </button>
            <button
              type="button"
              class="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              (click)="applyEquipamentoFilters()"
            >
              Filtrar
            </button>
          </div>
        </section>

        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          @if (loadingEquipamentos()) {
            <div class="p-8 text-center text-sm text-slate-500">Carregando inventário...</div>
          } @else if (loadError()) {
            <div class="p-6 text-center text-sm text-rose-700" role="alert">
              {{ loadError() }}
            </div>
          } @else if (equipamentos().length === 0) {
            <div class="p-10 text-center text-sm font-medium text-slate-700">
              Nenhum equipamento encontrado com os filtros aplicados.
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th class="px-4 py-3">Identificação</th>
                    <th class="px-4 py-3">Equipamento</th>
                    <th class="px-4 py-3">Laboratório Atual</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (eq of equipamentos(); track eq.id) {
                    <tr class="transition hover:bg-slate-50/70">
                      <td class="whitespace-nowrap px-4 py-3">
                        @if (eq.numeroPatrimonio) {
                          <p class="font-mono font-semibold text-slate-900">
                            {{ eq.numeroPatrimonio }}
                          </p>
                        }
                        @if (eq.tagInterna) {
                          <p class="font-mono text-xs text-ifce-800">
                            Tag: {{ eq.tagInterna }}
                          </p>
                        }
                      </td>
                      <td class="px-4 py-3">
                        <p class="font-semibold text-slate-900">{{ eq.categoria }}</p>
                        <p class="text-xs text-slate-500">
                          {{ eq.fabricanteModelo || 'Modelo não informado' }}
                        </p>
                      </td>
                      <td class="px-4 py-3 text-slate-700">
                        <p class="font-medium">{{ eq.laboratorioNome }}</p>
                        <p class="text-xs text-slate-500">
                          {{ eq.laboratorioBloco }} • Sala {{ eq.laboratorioSala }}
                        </p>
                      </td>
                      <td class="whitespace-nowrap px-4 py-3">
                        <app-status-badge [status]="eq.statusOperacional" />
                        @if (eq.protocoloMovimentacaoAtiva) {
                          <p class="mt-1 font-mono text-[11px] font-semibold text-sky-800">
                            {{ eq.protocoloMovimentacaoAtiva }}
                          </p>
                        }
                      </td>
                      <td class="whitespace-nowrap px-4 py-3 text-right">
                        <div class="inline-flex flex-wrap items-center justify-end gap-2">
                          <button
                            *appHasRole="['ADMINISTRADOR', 'TECNICO', 'DOCENTE']"
                            type="button"
                            class="rounded-md border px-2.5 py-1 text-xs font-semibold transition"
                            [class]="
                              podeMovimentar(eq)
                                ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                                : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                            "
                            [disabled]="!podeMovimentar(eq)"
                            [title]="motivoBloqueioMovimentacao(eq)"
                            (click)="openMovimentacaoModal(eq)"
                          >
                            Movimentar
                          </button>

                          <button
                            *appHasRole="['ADMINISTRADOR', 'TECNICO']"
                            type="button"
                            class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                            [disabled]="eq.statusOperacional === 'INATIVO'"
                            (click)="openEditModal(eq)"
                          >
                            Editar
                          </button>

                          <button
                            *appHasRole="['ADMINISTRADOR']"
                            type="button"
                            class="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                            [disabled]="!podeInativar(eq)"
                            (click)="openInativarModal(eq)"
                          >
                            Inativar
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <app-pagination
              [page]="pageEquipamentos().page"
              [size]="pageEquipamentos().size"
              [totalElements]="pageEquipamentos().totalElements"
              [totalPages]="pageEquipamentos().totalPages"
              (pageChange)="onEquipamentoPageChange($event)"
            />
          }
        </section>
      } @else {
        <app-movimentacoes-pendentes-panel
          [movimentacoes]="movimentacoes()"
          [loading]="loadingMovimentacoes()"
          [processingId]="processingMovId()"
          [statusFiltro]="movStatusFiltro()"
          (statusFiltroChange)="onMovStatusFiltroChange($event)"
          (confirmarRecebimento)="onConfirmarRecebimento($event)"
          (cancelarMovimentacao)="onCancelarMovimentacao($event)"
        />

        @if (pageMovimentacoes().totalElements > 0) {
          <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <app-pagination
              [page]="pageMovimentacoes().page"
              [size]="pageMovimentacoes().size"
              [totalElements]="pageMovimentacoes().totalElements"
              [totalPages]="pageMovimentacoes().totalPages"
              (pageChange)="onMovPageChange($event)"
            />
          </div>
        }
      }
    </div>

    <app-equipamento-form-modal
      [open]="formModalOpen()"
      [equipamento]="editingEquipamento()"
      [laboratorios]="laboratorios()"
      [saving]="savingForm()"
      [serverError]="formServerError()"
      [fieldErrors]="formViolations()"
      (save)="onSaveEquipamento($event)"
      (close)="closeFormModal()"
    />

    <app-movimentacao-modal
      [open]="movModalTarget() !== null"
      [equipamento]="movModalTarget()"
      [laboratorios]="laboratorios()"
      [saving]="savingMov()"
      [serverError]="movModalError()"
      (confirm)="onSolicitarMovimentacao($event)"
      (close)="closeMovModal()"
    />

    <app-confirm-modal
      [open]="inativarTarget() !== null"
      title="Baixa Patrimonial (Soft Delete)"
      [message]="inativarConfirmMessage()"
      confirmLabel="Confirmar Baixa (INATIVO)"
      variant="danger"
      [loading]="inativando()"
      [errorMessage]="inativarError()"
      (confirm)="confirmInativar()"
      (cancel)="closeInativarModal()"
    />
  `,
})
export class InventarioListPage implements OnInit {
  private readonly inventarioService = inject(InventarioService);
  private readonly toastService = inject(ToastService);

  protected readonly activeTab = signal<'EQUIPAMENTOS' | 'MOVIMENTACOES'>('EQUIPAMENTOS');
  protected readonly laboratorios = signal<readonly LaboratorioOption[]>([]);

  // Filtros e paginação — Equipamentos
  protected readonly busca = signal('');
  protected readonly laboratorioFiltro = signal('');
  protected readonly statusFiltro = signal<StatusOperacionalEquipamento | ''>('');
  protected readonly incluirInativos = signal(false);
  protected readonly pageEq = signal(0);
  protected readonly pageSize = 15;

  protected readonly loadingEquipamentos = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly pageEquipamentos = signal<PageResponse<Equipamento>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });
  protected readonly equipamentos = computed(() => this.pageEquipamentos().content);

  // Movimentações
  protected readonly movStatusFiltro = signal<StatusChamadoMovimentacao | ''>('ABERTO');
  protected readonly pageMov = signal(0);
  protected readonly loadingMovimentacoes = signal(false);
  protected readonly processingMovId = signal<number | null>(null);
  protected readonly pendentesCount = signal(0);
  protected readonly pageMovimentacoes = signal<PageResponse<Movimentacao>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });
  protected readonly movimentacoes = computed(() => this.pageMovimentacoes().content);

  // Modal Cadastro/Edição
  protected readonly formModalOpen = signal(false);
  protected readonly editingEquipamento = signal<Equipamento | null>(null);
  protected readonly savingForm = signal(false);
  protected readonly formServerError = signal<string | null>(null);
  protected readonly formViolations = signal<readonly ProblemViolation[]>([]);

  // Modal Movimentação UC06
  protected readonly movModalTarget = signal<Equipamento | null>(null);
  protected readonly savingMov = signal(false);
  protected readonly movModalError = signal<string | null>(null);

  // Modal Inativação RNF-04
  protected readonly inativarTarget = signal<Equipamento | null>(null);
  protected readonly inativando = signal(false);
  protected readonly inativarError = signal<string | null>(null);

  protected readonly inativarConfirmMessage = computed(() => {
    const target = this.inativarTarget();
    if (!target) {
      return '';
    }
    const idLabel = target.numeroPatrimonio || target.tagInterna;
    return `Deseja realizar a baixa lógica (INATIVO) do equipamento ${target.categoria} (${idLabel})? O histórico permanecerá preservado por no mínimo 12 meses (RNF-04).`;
  });

  ngOnInit(): void {
    this.loadLaboratorios();
    this.loadEquipamentos();
    this.loadMovimentacoes();
  }

  protected switchTab(tab: 'EQUIPAMENTOS' | 'MOVIMENTACOES'): void {
    this.activeTab.set(tab);
    if (tab === 'MOVIMENTACOES') {
      this.loadMovimentacoes();
    } else {
      this.loadEquipamentos();
    }
  }

  protected loadLaboratorios(): void {
    this.inventarioService.listarLaboratorios().subscribe({
      next: (labs) => this.laboratorios.set(labs),
      error: () => this.laboratorios.set([]),
    });
  }

  protected loadEquipamentos(): void {
    this.loadingEquipamentos.set(true);
    this.loadError.set(null);

    const labId = this.laboratorioFiltro() ? Number(this.laboratorioFiltro()) : null;
    this.inventarioService
      .listarEquipamentos({
        laboratorioId: labId,
        statusOperacional: this.statusFiltro(),
        busca: this.busca(),
        incluirInativos: this.incluirInativos() || this.statusFiltro() === 'INATIVO',
        page: this.pageEq(),
        size: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.pageEquipamentos.set(res);
          this.loadingEquipamentos.set(false);
        },
        error: (err) => {
          this.loadingEquipamentos.set(false);
          this.loadError.set(extractProblemDetail(err).detail);
        },
      });
  }

  protected loadMovimentacoes(): void {
    this.loadingMovimentacoes.set(true);
    this.inventarioService
      .listarMovimentacoes({
        statusChamado: this.movStatusFiltro(),
        page: this.pageMov(),
        size: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.pageMovimentacoes.set(res);
          if (this.movStatusFiltro() === 'ABERTO') {
            this.pendentesCount.set(res.totalElements);
          }
          this.loadingMovimentacoes.set(false);
        },
        error: () => {
          this.loadingMovimentacoes.set(false);
        },
      });
  }

  protected applyEquipamentoFilters(): void {
    this.pageEq.set(0);
    this.loadEquipamentos();
  }

  protected clearEquipamentoFilters(): void {
    this.busca.set('');
    this.laboratorioFiltro.set('');
    this.statusFiltro.set('');
    this.incluirInativos.set(false);
    this.pageEq.set(0);
    this.loadEquipamentos();
  }

  protected onLabFiltroChange(event: Event): void {
    this.laboratorioFiltro.set((event.target as HTMLSelectElement).value);
    this.applyEquipamentoFilters();
  }

  protected onStatusFiltroChange(event: Event): void {
    this.statusFiltro.set(
      (event.target as HTMLSelectElement).value as StatusOperacionalEquipamento | '',
    );
    this.applyEquipamentoFilters();
  }

  protected onIncluirInativosChange(event: Event): void {
    this.incluirInativos.set((event.target as HTMLInputElement).checked);
    this.applyEquipamentoFilters();
  }

  protected onEquipamentoPageChange(newPage: number): void {
    this.pageEq.set(newPage);
    this.loadEquipamentos();
  }

  protected onMovStatusFiltroChange(status: StatusChamadoMovimentacao | ''): void {
    this.movStatusFiltro.set(status);
    this.pageMov.set(0);
    this.loadMovimentacoes();
  }

  protected onMovPageChange(newPage: number): void {
    this.pageMov.set(newPage);
    this.loadMovimentacoes();
  }

  protected podeMovimentar(eq: Equipamento): boolean {
    return eq.statusOperacional === 'OPERACIONAL' && !eq.possuiOrdemServicoAberta;
  }

  protected motivoBloqueioMovimentacao(eq: Equipamento): string {
    if (eq.statusOperacional === 'EM_MANUTENCAO' || eq.possuiOrdemServicoAberta) {
      return 'Este item não pode ser movido pois encontra-se sob manutenção técnica';
    }
    if (eq.statusOperacional === 'EM_TRANSFERENCIA') {
      return 'Equipamento já se encontra em transferência ativa.';
    }
    if (eq.statusOperacional === 'INATIVO') {
      return 'Equipamento inativo não pode ser movimentado.';
    }
    if (eq.statusOperacional === 'COM_DEFEITO') {
      return 'Equipamento com defeito deve passar por manutenção antes de ser transferido.';
    }
    return 'Solicitar movimentação entre laboratórios';
  }

  protected podeInativar(eq: Equipamento): boolean {
    return (
      eq.statusOperacional !== 'INATIVO' &&
      eq.statusOperacional !== 'EM_MANUTENCAO' &&
      eq.statusOperacional !== 'EM_TRANSFERENCIA' &&
      !eq.possuiOrdemServicoAberta
    );
  }

  protected openCreateModal(): void {
    this.editingEquipamento.set(null);
    this.formServerError.set(null);
    this.formViolations.set([]);
    this.formModalOpen.set(true);
  }

  protected openEditModal(eq: Equipamento): void {
    this.editingEquipamento.set(eq);
    this.formServerError.set(null);
    this.formViolations.set([]);
    this.formModalOpen.set(true);
  }

  protected closeFormModal(): void {
    if (this.savingForm()) {
      return;
    }
    this.formModalOpen.set(false);
    this.editingEquipamento.set(null);
  }

  protected onSaveEquipamento(value: EquipamentoFormValue): void {
    this.savingForm.set(true);
    this.formServerError.set(null);
    this.formViolations.set([]);

    const target = this.editingEquipamento();
    const request$ = target
      ? this.inventarioService.atualizarEquipamento(target.id, {
          numeroPatrimonio: value.numeroPatrimonio,
          categoria: value.categoria,
          fabricanteModelo: value.fabricanteModelo,
        })
      : this.inventarioService.cadastrarEquipamento({
          idLaboratorio: value.idLaboratorio,
          numeroPatrimonio: value.numeroPatrimonio,
          categoria: value.categoria,
          fabricanteModelo: value.fabricanteModelo,
        });

    request$.subscribe({
      next: (saved) => {
        this.savingForm.set(false);
        this.formModalOpen.set(false);
        const tagInfo = saved.tagInterna && !target ? ` (Tag gerada: ${saved.tagInterna})` : '';
        this.toastService.success(
          target
            ? 'Equipamento atualizado com sucesso.'
            : `Equipamento cadastrado com sucesso${tagInfo}.`,
        );
        this.loadEquipamentos();
      },
      error: (err) => {
        this.savingForm.set(false);
        const problem = extractProblemDetail(err);
        this.formServerError.set(problem.detail);
        this.formViolations.set(problem.violations ?? []);
      },
    });
  }

  protected openMovimentacaoModal(eq: Equipamento): void {
    this.movModalTarget.set(eq);
    this.movModalError.set(null);
  }

  protected closeMovModal(): void {
    if (this.savingMov()) {
      return;
    }
    this.movModalTarget.set(null);
    this.movModalError.set(null);
  }

  protected onSolicitarMovimentacao(payload: SolicitarMovimentacaoPayload): void {
    this.savingMov.set(true);
    this.movModalError.set(null);

    this.inventarioService.solicitarMovimentacao(payload).subscribe({
      next: (mov) => {
        this.savingMov.set(false);
        this.movModalTarget.set(null);
        this.toastService.success(
          `Movimentação solicitada com sucesso (${mov.protocolo}). Aguardando confirmação no destino.`,
        );
        this.loadEquipamentos();
        this.loadMovimentacoes();
      },
      error: (err) => {
        this.savingMov.set(false);
        this.movModalError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected onConfirmarRecebimento(chamadoId: number): void {
    this.processingMovId.set(chamadoId);
    this.inventarioService.confirmarRecebimento(chamadoId).subscribe({
      next: (mov) => {
        this.processingMovId.set(null);
        this.toastService.success(
          `Recebimento confirmado (${mov.protocolo}). Ativo transferido para ${mov.labDestinoNome}.`,
        );
        this.loadMovimentacoes();
        this.loadEquipamentos();
      },
      error: (err) => {
        this.processingMovId.set(null);
        this.toastService.error(extractProblemDetail(err).detail);
      },
    });
  }

  protected onCancelarMovimentacao(event: CancelarMovimentacaoEvent): void {
    this.processingMovId.set(event.idChamado);
    this.inventarioService
      .cancelarMovimentacao(event.idChamado, event.motivoCancelamento)
      .subscribe({
        next: (mov) => {
          this.processingMovId.set(null);
          this.toastService.info(`Movimentação ${mov.protocolo} cancelada.`);
          this.loadMovimentacoes();
          this.loadEquipamentos();
        },
        error: (err) => {
          this.processingMovId.set(null);
          this.toastService.error(extractProblemDetail(err).detail);
        },
      });
  }

  protected openInativarModal(eq: Equipamento): void {
    this.inativarTarget.set(eq);
    this.inativarError.set(null);
  }

  protected closeInativarModal(): void {
    if (this.inativando()) {
      return;
    }
    this.inativarTarget.set(null);
    this.inativarError.set(null);
  }

  protected confirmInativar(): void {
    const target = this.inativarTarget();
    if (!target) {
      return;
    }
    this.inativando.set(true);
    this.inativarError.set(null);

    this.inventarioService.inativarEquipamento(target.id).subscribe({
      next: () => {
        this.inativando.set(false);
        this.inativarTarget.set(null);
        this.toastService.success('Equipamento inativado (baixa lógica RNF-04) com sucesso.');
        this.loadEquipamentos();
      },
      error: (err) => {
        this.inativando.set(false);
        this.inativarError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected asInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
