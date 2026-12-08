import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { ConfirmModalComponent } from '../../../shared/components/confirm-modal.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { HasRoleDirective } from '../../../shared/directives/has-role.directive';
import { PageResponse, extractProblemDetail } from '../../../shared/models/api.models';
import { ToastService } from '../../../shared/services/toast.service';
import {
  DecisaoMotivoModalComponent,
  ModoDecisaoMotivo,
} from '../components/decisao-motivo-modal.component';
import { NovaSolicitacaoModalComponent } from '../components/nova-solicitacao-modal.component';
import {
  CriarSolicitacaoAcessoRequest,
  LaboratorioOpcao,
  SOLICITACAO_STATUS_OPTIONS,
  SolicitacaoAcessoItem,
  StatusSolicitacaoAcesso,
} from '../solicitacao-acesso.models';
import { SolicitacoesAcessoService } from '../solicitacoes-acesso.service';

@Component({
  selector: 'app-solicitacoes-acesso-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    StatusBadgeComponent,
    PaginationComponent,
    ConfirmModalComponent,
    HasRoleDirective,
    NovaSolicitacaoModalComponent,
    DecisaoMotivoModalComponent,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Solicitações de Acesso Extra
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            @if (isAdmin()) {
              Analise solicitações temporárias de docentes para acesso a laboratórios ativos.
            } @else {
              Solicite acesso temporário a laboratórios e acompanhe o parecer da administração.
            }
          </p>
        </div>

        <button
          *appHasRole="['DOCENTE']"
          type="button"
          class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800"
          (click)="openNovaSolicitacaoModal()"
        >
          + Nova Solicitação
        </button>
      </div>

      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="lg:col-span-2">
            <label for="sol-filtro-busca" class="block text-xs font-medium text-slate-600">
              Buscar por protocolo, laboratório ou justificativa
            </label>
            <input
              id="sol-filtro-busca"
              type="text"
              placeholder="Ex.: CHM-20261208, Lab Redes..."
              class="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="busca()"
              (input)="onBuscaInput($event)"
            />
          </div>

          <div>
            <label for="sol-filtro-status" class="block text-xs font-medium text-slate-600">
              Status
            </label>
            <select
              id="sol-filtro-status"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="statusFiltro()"
              (change)="onStatusChange($event)"
            >
              <option value="">Todos</option>
              @for (opt of statusOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>

          <div>
            <label for="sol-filtro-lab" class="block text-xs font-medium text-slate-600">
              Laboratório
            </label>
            <select
              id="sol-filtro-lab"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              [value]="laboratorioFiltro() ?? ''"
              (change)="onLaboratorioChange($event)"
            >
              <option value="">Todos</option>
              @for (lab of laboratorios(); track lab.id) {
                <option [value]="lab.id">{{ lab.nomeIdentificacao }}</option>
              }
            </select>
          </div>
        </div>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        @if (loading()) {
          <div class="p-8 text-center text-sm text-slate-500">
            Carregando solicitações de acesso...
          </div>
        } @else if (pageData().content.length === 0) {
          <div class="p-8 text-center text-sm text-slate-500">
            Nenhuma solicitação de acesso encontrada para os filtros selecionados.
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead
                class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                <tr>
                  <th class="px-4 py-3">Protocolo</th>
                  @if (isAdmin()) {
                    <th class="px-4 py-3">Solicitante</th>
                  }
                  <th class="px-4 py-3">Laboratório</th>
                  <th class="px-4 py-3">Período de Acesso</th>
                  <th class="px-4 py-3">Justificativa e Parecer</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 bg-white">
                @for (item of pageData().content; track item.id) {
                  <tr class="hover:bg-slate-50/70">
                    <td class="whitespace-nowrap px-4 py-3 align-top">
                      <span class="font-mono text-xs font-semibold tabular-nums text-ifce-800">
                        {{ item.protocolo }}
                      </span>
                      <span class="mt-1 block text-xs tabular-nums text-slate-500">
                        {{ item.dataAbertura | date: 'dd/MM/yyyy HH:mm' }}
                      </span>
                    </td>

                    @if (isAdmin()) {
                      <td class="px-4 py-3 align-top">
                        <p class="font-medium text-slate-900">{{ item.solicitanteNome }}</p>
                        <p class="text-xs tabular-nums text-slate-600">
                          SIAPE {{ item.solicitanteMatricula }}
                        </p>
                        <p class="text-xs text-slate-500">{{ item.solicitanteEmail }}</p>
                      </td>
                    }

                    <td class="px-4 py-3 align-top">
                      <p class="font-medium text-slate-900">{{ item.laboratorioNome }}</p>
                      <p class="text-xs text-slate-500">
                        {{ item.laboratorioBloco }} • Sala {{ item.laboratorioSala }}
                      </p>
                    </td>

                    <td
                      class="whitespace-nowrap px-4 py-3 align-top text-xs tabular-nums text-slate-700"
                    >
                      <p class="font-medium text-slate-900">
                        {{ item.periodoAcessoInicio | date: 'dd/MM/yyyy' : 'UTC' }}
                      </p>
                      <p class="text-slate-500">
                        até {{ item.periodoAcessoFim | date: 'dd/MM/yyyy' : 'UTC' }}
                      </p>
                    </td>

                    <td class="max-w-xs px-4 py-3 align-top">
                      <p class="text-sm text-slate-700">{{ item.justificativa }}</p>
                      @if (item.motivoDecisao) {
                        <p
                          class="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                        >
                          <span class="font-semibold text-slate-800">Motivo da decisão:</span>
                          {{ item.motivoDecisao }}
                        </p>
                      }
                    </td>

                    <td class="whitespace-nowrap px-4 py-3 align-top">
                      <app-status-badge
                        [status]="item.statusChamado"
                        [label]="statusLabel(item.statusChamado)"
                      />
                    </td>

                    <td class="whitespace-nowrap px-4 py-3 text-right align-top">
                      <div class="inline-flex flex-wrap items-center justify-end gap-2">
                        <ng-container *appHasRole="['ADMINISTRADOR']">
                          @if (podeDecidirAdmin(item.statusChamado)) {
                            <button
                              type="button"
                              class="inline-flex items-center rounded-lg bg-ifce-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-ifce-800"
                              (click)="openAprovarModal(item)"
                            >
                              Aprovar Acesso
                            </button>
                            <button
                              type="button"
                              class="inline-flex items-center rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                              (click)="openMotivoModal('INDEFERIR', item)"
                            >
                              Indeferir
                            </button>
                          }
                        </ng-container>

                        <ng-container *appHasRole="['DOCENTE']">
                          @if (item.statusChamado === 'ABERTO') {
                            <button
                              type="button"
                              class="inline-flex items-center rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                              (click)="openMotivoModal('CANCELAR', item)"
                            >
                              Cancelar
                            </button>
                          }
                        </ng-container>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [page]="pageData().page"
            [size]="pageData().size"
            [totalElements]="pageData().totalElements"
            [totalPages]="pageData().totalPages"
            (pageChange)="onPageChange($event)"
          />
        }
      </section>

      <app-nova-solicitacao-modal
        [open]="novaModalAberto()"
        [laboratorios]="laboratorios()"
        [saving]="savingNova()"
        [serverError]="novaModalError()"
        (close)="closeNovaSolicitacaoModal()"
        (submitForm)="onCriarSolicitacaoSubmit($event)"
      />

      <app-confirm-modal
        [open]="aprovarTarget() !== null"
        title="Aprovar Solicitação de Acesso"
        [message]="mensagemConfirmacaoAprovacao()"
        confirmLabel="Aprovar Acesso"
        cancelLabel="Cancelar"
        variant="primary"
        [loading]="savingAprovacao()"
        [errorMessage]="aprovacaoError()"
        (confirm)="onConfirmarAprovacao()"
        (cancel)="closeAprovarModal()"
      />

      <app-decisao-motivo-modal
        [open]="motivoTarget() !== null"
        [modo]="motivoModo()"
        [protocolo]="motivoTarget()?.protocolo ?? ''"
        [saving]="savingMotivo()"
        [serverError]="motivoError()"
        (close)="closeMotivoModal()"
        (submitMotivo)="onConfirmarMotivo($event)"
      />
    </div>
  `,
})
export class SolicitacoesAcessoListPage implements OnInit {
  private readonly solicitacoesService = inject(SolicitacoesAcessoService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly perfil = this.authService.perfil;
  protected readonly isAdmin = computed(() => this.perfil() === 'ADMINISTRADOR');
  protected readonly statusOptions = SOLICITACAO_STATUS_OPTIONS;

  protected readonly loading = signal(false);
  protected readonly pageData = signal<PageResponse<SolicitacaoAcessoItem>>({
    content: [],
    page: 0,
    size: 15,
    totalElements: 0,
    totalPages: 0,
  });

  protected readonly busca = signal('');
  protected readonly statusFiltro = signal<StatusSolicitacaoAcesso | ''>('');
  protected readonly laboratorioFiltro = signal<number | null>(null);
  protected readonly currentPage = signal(0);
  protected readonly laboratorios = signal<LaboratorioOpcao[]>([]);

  protected readonly novaModalAberto = signal(false);
  protected readonly savingNova = signal(false);
  protected readonly novaModalError = signal<string | null>(null);

  protected readonly aprovarTarget = signal<SolicitacaoAcessoItem | null>(null);
  protected readonly savingAprovacao = signal(false);
  protected readonly aprovacaoError = signal<string | null>(null);

  protected readonly motivoTarget = signal<SolicitacaoAcessoItem | null>(null);
  protected readonly motivoModo = signal<ModoDecisaoMotivo>('INDEFERIR');
  protected readonly savingMotivo = signal(false);
  protected readonly motivoError = signal<string | null>(null);

  protected readonly mensagemConfirmacaoAprovacao = computed(() => {
    const target = this.aprovarTarget();
    if (!target) {
      return '';
    }
    return `Deseja aprovar a solicitação ${target.protocolo} para ${target.solicitanteNome} no laboratório ${target.laboratorioNome}?`;
  });

  ngOnInit(): void {
    this.carregarLaboratorios();
    this.carregarSolicitacoes();
  }

  protected statusLabel(status: StatusSolicitacaoAcesso): string {
    switch (status) {
      case 'ABERTO':
        return 'Pendente';
      case 'EM_ATENDIMENTO':
        return 'Em análise';
      case 'AGUARDANDO_INFORMACAO':
        return 'Aguardando Info';
      case 'CONCLUIDO':
        return 'Aprovada';
      case 'CANCELADO':
        return 'Indeferida / Cancelada';
    }
  }

  protected podeDecidirAdmin(status: StatusSolicitacaoAcesso): boolean {
    return status === 'ABERTO' || status === 'EM_ATENDIMENTO';
  }

  protected carregarSolicitacoes(): void {
    this.loading.set(true);
    this.solicitacoesService
      .listar({
        busca: this.busca(),
        status: this.statusFiltro(),
        laboratorioId: this.laboratorioFiltro(),
        page: this.currentPage(),
        size: 15,
      })
      .subscribe({
        next: (res) => {
          this.pageData.set(res);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  private carregarLaboratorios(): void {
    this.solicitacoesService.listarLaboratoriosAtivos().subscribe({
      next: (labs) => this.laboratorios.set(labs),
    });
  }

  protected onBuscaInput(event: Event): void {
    this.busca.set((event.target as HTMLInputElement).value);
    this.currentPage.set(0);
    this.carregarSolicitacoes();
  }

  protected onStatusChange(event: Event): void {
    this.statusFiltro.set(
      (event.target as HTMLSelectElement).value as StatusSolicitacaoAcesso | '',
    );
    this.currentPage.set(0);
    this.carregarSolicitacoes();
  }

  protected onLaboratorioChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.laboratorioFiltro.set(val ? Number(val) : null);
    this.currentPage.set(0);
    this.carregarSolicitacoes();
  }

  protected onPageChange(page: number): void {
    this.currentPage.set(page);
    this.carregarSolicitacoes();
  }

  protected openNovaSolicitacaoModal(): void {
    this.novaModalError.set(null);
    this.novaModalAberto.set(true);
  }

  protected closeNovaSolicitacaoModal(): void {
    this.novaModalAberto.set(false);
    this.novaModalError.set(null);
  }

  protected onCriarSolicitacaoSubmit(payload: CriarSolicitacaoAcessoRequest): void {
    this.savingNova.set(true);
    this.novaModalError.set(null);
    this.solicitacoesService.criar(payload).subscribe({
      next: (criada) => {
        this.savingNova.set(false);
        this.novaModalAberto.set(false);
        this.toastService.success(
          `Solicitação ${criada.protocolo} enviada para análise.`,
          'Solicitação Registrada',
        );
        this.currentPage.set(0);
        this.carregarSolicitacoes();
      },
      error: (err: unknown) => {
        this.savingNova.set(false);
        this.novaModalError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected openAprovarModal(item: SolicitacaoAcessoItem): void {
    this.aprovacaoError.set(null);
    this.aprovarTarget.set(item);
  }

  protected closeAprovarModal(): void {
    this.aprovarTarget.set(null);
    this.aprovacaoError.set(null);
  }

  protected onConfirmarAprovacao(): void {
    const target = this.aprovarTarget();
    if (!target) {
      return;
    }

    this.savingAprovacao.set(true);
    this.aprovacaoError.set(null);
    this.solicitacoesService.aprovar(target.id).subscribe({
      next: (atualizada) => {
        this.savingAprovacao.set(false);
        this.aprovarTarget.set(null);
        this.toastService.success(
          `Acesso temporário concedido para a solicitação ${atualizada.protocolo}.`,
          'Solicitação Aprovada',
        );
        this.carregarSolicitacoes();
      },
      error: (err: unknown) => {
        this.savingAprovacao.set(false);
        this.aprovacaoError.set(extractProblemDetail(err).detail);
      },
    });
  }

  protected openMotivoModal(modo: ModoDecisaoMotivo, item: SolicitacaoAcessoItem): void {
    this.motivoModo.set(modo);
    this.motivoError.set(null);
    this.motivoTarget.set(item);
  }

  protected closeMotivoModal(): void {
    this.motivoTarget.set(null);
    this.motivoError.set(null);
  }

  protected onConfirmarMotivo(motivo: string): void {
    const target = this.motivoTarget();
    if (!target) {
      return;
    }

    const modo = this.motivoModo();
    this.savingMotivo.set(true);
    this.motivoError.set(null);

    const request$ =
      modo === 'INDEFERIR'
        ? this.solicitacoesService.indeferir(target.id, { motivo })
        : this.solicitacoesService.cancelar(target.id, { motivoCancelamento: motivo });

    request$.subscribe({
      next: (atualizada) => {
        this.savingMotivo.set(false);
        this.motivoTarget.set(null);
        this.toastService.success(
          modo === 'INDEFERIR'
            ? `Solicitação ${atualizada.protocolo} indeferida.`
            : `Solicitação ${atualizada.protocolo} cancelada.`,
          modo === 'INDEFERIR' ? 'Solicitação Indeferida' : 'Solicitação Cancelada',
        );
        this.carregarSolicitacoes();
      },
      error: (err: unknown) => {
        this.savingMotivo.set(false);
        this.motivoError.set(extractProblemDetail(err).detail);
      },
    });
  }
}
