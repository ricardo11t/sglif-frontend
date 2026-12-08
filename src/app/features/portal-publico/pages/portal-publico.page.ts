import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { PageResponse, extractProblemDetail } from '../../../shared/models/api.models';
import { LaboratorioPublicoDetalheModalComponent } from '../components/laboratorio-publico-detalhe-modal.component';
import {
  BlocoGrupoLaboratorios,
  EstadoOperacionalLaboratorio,
  LaboratorioPublicoDetalhe,
  LaboratorioPublicoResumo,
  calcularPercentualOperacional,
  formatEstadoOperacionalLabel,
} from '../portal-publico.models';
import { PortalPublicoService } from '../portal-publico.service';

@Component({
  selector: 'app-portal-publico-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    StatusBadgeComponent,
    PaginationComponent,
    LaboratorioPublicoDetalheModalComponent,
  ],
  template: `
    <div class="min-h-screen bg-slate-50 text-slate-900">
      <div class="h-1 bg-ifce-700"></div>

      <header class="border-b border-slate-200 bg-white">
        <div
          class="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
        >
          <div class="flex items-center gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ifce-700 text-sm font-bold tracking-tight text-white"
            >
              IFCE
            </div>
            <div>
              <h1 class="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Portal de Disponibilidade de Laboratórios
              </h1>
              <p class="text-sm text-slate-600">
                Consulta pública da situação operacional e disponibilidade de equipamentos dos
                laboratórios do campus.
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3 self-start sm:self-auto">
            @if (isAuthenticated()) {
              <a
                routerLink="/inicio"
                class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800"
              >
                Ir para o Sistema
              </a>
            } @else {
              <a
                routerLink="/login"
                class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-ifce-800"
              >
                Entrar no SGLIF
              </a>
            }
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section
          aria-label="Resumo operacional"
          class="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          <div class="px-5 py-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Laboratórios</p>
            <p class="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {{ resumoGeral().totalLabs }}
            </p>
          </div>
          <div class="px-5 py-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Operacionais</p>
            <p class="mt-1 text-2xl font-bold text-ifce-700 tabular-nums">
              {{ resumoGeral().operacionais }}
            </p>
          </div>
          <div class="px-5 py-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Em Atenção / Interditados
            </p>
            <p class="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {{ resumoGeral().manutencaoParcial + resumoGeral().interditados }}
            </p>
          </div>
          <div class="px-5 py-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Equipamentos Operacionais
            </p>
            <p class="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {{ resumoGeral().equipamentosOperacionais }} / {{ resumoGeral().equipamentosTotais }}
            </p>
          </div>
        </section>

        <section
          aria-label="Filtros de laboratórios"
          class="rounded-2xl border border-slate-200 bg-white p-4"
        >
          <form (submit)="onFilterSubmit($event)" novalidate>
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  for="pub-busca"
                  class="block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Buscar laboratório
                </label>
                <input
                  id="pub-busca"
                  type="search"
                  [value]="busca()"
                  (input)="onBuscaInput($event)"
                  placeholder="Nome, sala, bloco ou curso..."
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  for="pub-bloco"
                  class="block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Bloco
                </label>
                <select
                  id="pub-bloco"
                  [value]="blocoFiltro()"
                  (change)="onBlocoChange($event)"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                >
                  <option value="">Todos os blocos</option>
                  @for (bloco of blocosDisponiveis(); track bloco) {
                    <option [value]="bloco">{{ bloco }}</option>
                  }
                </select>
              </div>

              <div>
                <label
                  for="pub-curso"
                  class="block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Curso
                </label>
                <select
                  id="pub-curso"
                  [value]="cursoFiltro()"
                  (change)="onCursoChange($event)"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                >
                  <option value="">Todos os cursos</option>
                  @for (curso of cursosDisponiveis(); track curso) {
                    <option [value]="curso">{{ curso }}</option>
                  }
                </select>
              </div>

              <div>
                <label
                  for="pub-estado"
                  class="block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Situação operacional
                </label>
                <select
                  id="pub-estado"
                  [value]="estadoFiltro()"
                  (change)="onEstadoChange($event)"
                  class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
                >
                  <option value="">Todas as situações</option>
                  <option value="OPERACIONAL">Operacional</option>
                  <option value="MANUTENCAO_PARCIAL">Manutenção Parcial</option>
                  <option value="INTERDITADO">Interditado</option>
                </select>
              </div>
            </div>

            <div class="mt-3 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                (click)="clearFilters()"
              >
                Limpar filtros
              </button>
              <button
                type="submit"
                class="rounded-lg bg-ifce-700 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-ifce-800"
              >
                Filtrar
              </button>
            </div>
          </form>
        </section>

        @if (loading()) {
          <div
            role="status"
            class="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600"
          >
            Carregando disponibilidade dos laboratórios...
          </div>
        } @else if (loadError()) {
          <div role="alert" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <p class="text-sm font-medium text-rose-800">{{ loadError() }}</p>
            <button
              type="button"
              class="mt-3 rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-50"
              (click)="carregarLaboratorios()"
            >
              Tentar novamente
            </button>
          </div>
        } @else if (laboratorios().length === 0) {
          <div role="status" class="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p class="text-sm font-medium text-slate-700">
              @if (hasActiveFilters()) {
                Nenhum laboratório encontrado com os filtros selecionados.
              } @else {
                Nenhum laboratório cadastrado no portal no momento.
              }
            </p>
            @if (hasActiveFilters()) {
              <button
                type="button"
                class="mt-3 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                (click)="clearFilters()"
              >
                Limpar filtros
              </button>
            }
          </div>
        } @else {
          <div class="space-y-8">
            @for (grupo of gruposPorBloco(); track grupo.bloco) {
              <section [attr.aria-label]="'Laboratórios do ' + grupo.bloco" class="space-y-4">
                <div
                  class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5"
                >
                  <h2 class="text-lg font-bold text-slate-900">{{ grupo.bloco }}</h2>
                  <p class="text-xs font-medium text-slate-600 tabular-nums">
                    {{ grupo.laboratorios.length }}
                    {{ grupo.laboratorios.length === 1 ? 'laboratório' : 'laboratórios' }}
                  </p>
                </div>

                <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  @for (lab of grupo.laboratorios; track lab.id) {
                    <article
                      class="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-ifce-600/50"
                    >
                      <div class="space-y-3">
                        <div class="flex items-start justify-between gap-3">
                          <div class="min-w-0">
                            <h3 class="text-base font-bold text-slate-900">
                              {{ lab.nomeIdentificacao }}
                            </h3>
                            <p class="mt-0.5 text-xs font-medium text-slate-600">
                              Sala {{ lab.sala }} • {{ lab.curso || 'Uso Geral' }}
                            </p>
                          </div>

                          <app-status-badge
                            [status]="lab.estadoOperacional"
                            [label]="estadoLabel(lab.estadoOperacional)"
                          />
                        </div>

                        @if (lab.estadoOperacional === 'INTERDITADO') {
                          <div
                            role="alert"
                            class="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium leading-relaxed text-rose-900"
                          >
                            {{
                              lab.mensagemIndisponibilidade ||
                                'Este laboratório encontra-se temporariamente fechado para reformas/manutenção geral. Previsão de retorno: A definir'
                            }}
                          </div>
                        }

                        <div class="space-y-1.5 pt-1">
                          <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-medium text-slate-600">
                              Equipamentos operacionais
                            </span>
                            <span class="font-semibold text-slate-900 tabular-nums">
                              {{ lab.equipamentosOperacionais }} / {{ lab.equipamentosTotais }} ({{
                                percentualLab(lab)
                              }}%)
                            </span>
                          </div>

                          <div
                            class="h-2 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100"
                          >
                            <div
                              class="h-full rounded-full transition-all"
                              [class]="progressBarClass(lab.estadoOperacional)"
                              [style.width.%]="percentualLab(lab)"
                            ></div>
                          </div>

                          @if (lab.equipamentosTotais === 0) {
                            <p class="text-[11px] text-slate-500">
                              Nenhum equipamento ativo cadastrado.
                            </p>
                          } @else if (lab.chamadosManutencaoAbertos > 0) {
                            <p class="text-[11px] font-medium text-amber-800 tabular-nums">
                              {{ lab.chamadosManutencaoAbertos }}
                              {{
                                lab.chamadosManutencaoAbertos === 1
                                  ? 'chamado de manutenção em andamento'
                                  : 'chamados de manutenção em andamento'
                              }}
                            </p>
                          }
                        </div>
                      </div>

                      <div
                        class="mt-4 flex items-center justify-between gap-3 border-t border-slate-200 pt-3 text-xs"
                      >
                        <span class="text-slate-600 tabular-nums">
                          @if (lab.capacidadeAlunos !== null) {
                            Capacidade: {{ lab.capacidadeAlunos }} lugares
                          } @else {
                            Capacidade não informada
                          }
                        </span>

                        <button
                          type="button"
                          class="rounded-lg border border-ifce-200 bg-ifce-50 px-3 py-1.5 text-xs font-semibold text-ifce-800 transition hover:bg-ifce-100"
                          (click)="openDetalhes(lab)"
                        >
                          Ver equipamentos
                        </button>
                      </div>
                    </article>
                  }
                </div>
              </section>
            }
          </div>

          @if (pageData().totalPages > 1) {
            <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <app-pagination
                [page]="pageData().page"
                [size]="pageData().size"
                [totalElements]="pageData().totalElements"
                [totalPages]="pageData().totalPages"
                (pageChange)="onPageChange($event)"
              />
            </div>
          }
        }
      </main>
    </div>

    <app-laboratorio-publico-detalhe-modal
      [open]="modalOpen()"
      [laboratorio]="selectedDetalhe()"
      [loading]="detailLoading()"
      [errorMessage]="detailError()"
      (close)="closeDetalhes()"
    />
  `,
})
export class PortalPublicoPage implements OnInit {
  private readonly portalPublicoService = inject(PortalPublicoService);
  private readonly authService = inject(AuthService);

  private activeDetailRequestId = 0;

  protected readonly isAuthenticated = this.authService.isAuthenticated;

  protected readonly busca = signal('');
  protected readonly blocoFiltro = signal('');
  protected readonly cursoFiltro = signal('');
  protected readonly estadoFiltro = signal<EstadoOperacionalLaboratorio | ''>('');
  protected readonly page = signal(0);
  protected readonly pageSize = 50;

  protected readonly blocosDisponiveis = signal<string[]>([]);
  protected readonly cursosDisponiveis = signal<string[]>([]);

  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly pageData = signal<PageResponse<LaboratorioPublicoResumo>>({
    content: [],
    page: 0,
    size: 50,
    totalElements: 0,
    totalPages: 0,
  });

  protected readonly modalOpen = signal(false);
  protected readonly detailLoading = signal(false);
  protected readonly detailError = signal<string | null>(null);
  protected readonly selectedDetalhe = signal<LaboratorioPublicoDetalhe | null>(null);

  protected readonly laboratorios = computed(() => this.pageData().content);

  protected readonly hasActiveFilters = computed(() =>
    Boolean(this.busca().trim() || this.blocoFiltro() || this.cursoFiltro() || this.estadoFiltro()),
  );

  protected readonly gruposPorBloco = computed<BlocoGrupoLaboratorios[]>(() => {
    const grouped = new Map<string, LaboratorioPublicoResumo[]>();
    for (const lab of this.laboratorios()) {
      const list = grouped.get(lab.bloco);
      if (list) {
        list.push(lab);
      } else {
        grouped.set(lab.bloco, [lab]);
      }
    }

    const result: BlocoGrupoLaboratorios[] = [];
    for (const [bloco, labs] of grouped.entries()) {
      let operacionais = 0;
      let manutencaoParcial = 0;
      let interditados = 0;
      for (const lab of labs) {
        if (lab.estadoOperacional === 'OPERACIONAL') {
          operacionais++;
        } else if (lab.estadoOperacional === 'MANUTENCAO_PARCIAL') {
          manutencaoParcial++;
        } else if (lab.estadoOperacional === 'INTERDITADO') {
          interditados++;
        }
      }
      result.push({
        bloco,
        laboratorios: labs,
        operacionais,
        manutencaoParcial,
        interditados,
      });
    }
    return result;
  });

  protected readonly resumoGeral = computed(() => {
    const labs = this.laboratorios();
    let operacionais = 0;
    let manutencaoParcial = 0;
    let interditados = 0;
    let equipamentosOperacionais = 0;
    let equipamentosTotais = 0;

    for (const lab of labs) {
      if (lab.estadoOperacional === 'OPERACIONAL') {
        operacionais++;
      } else if (lab.estadoOperacional === 'MANUTENCAO_PARCIAL') {
        manutencaoParcial++;
      } else if (lab.estadoOperacional === 'INTERDITADO') {
        interditados++;
      }
      equipamentosOperacionais += lab.equipamentosOperacionais;
      equipamentosTotais += lab.equipamentosTotais;
    }

    return {
      totalLabs: labs.length,
      operacionais,
      manutencaoParcial,
      interditados,
      equipamentosOperacionais,
      equipamentosTotais,
    };
  });

  ngOnInit(): void {
    this.carregarFiltros();
    this.carregarLaboratorios();
  }

  protected carregarFiltros(): void {
    this.portalPublicoService.listarFiltros().subscribe({
      next: (filtros) => {
        this.blocosDisponiveis.set(filtros.blocos ?? []);
        this.cursosDisponiveis.set(filtros.cursos ?? []);
      },
      error: () => {
        this.blocosDisponiveis.set([]);
        this.cursosDisponiveis.set([]);
      },
    });
  }

  protected carregarLaboratorios(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.portalPublicoService
      .listar({
        bloco: this.blocoFiltro(),
        curso: this.cursoFiltro(),
        estadoOperacional: this.estadoFiltro(),
        busca: this.busca(),
        page: this.page(),
        size: this.pageSize,
      })
      .subscribe({
        next: (response) => {
          this.pageData.set(response);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const problem = extractProblemDetail(err);
          this.loadError.set(
            problem.detail || 'Não foi possível carregar a disponibilidade dos laboratórios.',
          );
          this.loading.set(false);
        },
      });
  }

  protected onBuscaInput(event: Event): void {
    this.busca.set((event.target as HTMLInputElement).value);
  }

  protected onBlocoChange(event: Event): void {
    this.blocoFiltro.set((event.target as HTMLSelectElement).value);
    this.page.set(0);
    this.carregarLaboratorios();
  }

  protected onCursoChange(event: Event): void {
    this.cursoFiltro.set((event.target as HTMLSelectElement).value);
    this.page.set(0);
    this.carregarLaboratorios();
  }

  protected onEstadoChange(event: Event): void {
    this.estadoFiltro.set(
      (event.target as HTMLSelectElement).value as EstadoOperacionalLaboratorio | '',
    );
    this.page.set(0);
    this.carregarLaboratorios();
  }

  protected onFilterSubmit(event: Event): void {
    event.preventDefault();
    this.applyFilters();
  }

  protected applyFilters(): void {
    this.page.set(0);
    this.carregarLaboratorios();
  }

  protected clearFilters(): void {
    this.busca.set('');
    this.blocoFiltro.set('');
    this.cursoFiltro.set('');
    this.estadoFiltro.set('');
    this.page.set(0);
    this.carregarLaboratorios();
  }

  protected onPageChange(nextPage: number): void {
    this.page.set(nextPage);
    this.carregarLaboratorios();
  }

  protected openDetalhes(lab: LaboratorioPublicoResumo): void {
    const requestId = ++this.activeDetailRequestId;
    this.modalOpen.set(true);
    this.detailLoading.set(true);
    this.detailError.set(null);
    this.selectedDetalhe.set(null);

    this.portalPublicoService.buscarPorId(lab.id).subscribe({
      next: (detalhe) => {
        if (requestId !== this.activeDetailRequestId) {
          return;
        }
        this.selectedDetalhe.set(detalhe);
        this.detailLoading.set(false);
      },
      error: (err: unknown) => {
        if (requestId !== this.activeDetailRequestId) {
          return;
        }
        const problem = extractProblemDetail(err);
        this.detailError.set(
          problem.detail || 'Não foi possível carregar os detalhes do laboratório.',
        );
        this.detailLoading.set(false);
      },
    });
  }

  protected closeDetalhes(): void {
    this.activeDetailRequestId++;
    this.modalOpen.set(false);
    this.detailLoading.set(false);
    this.detailError.set(null);
    this.selectedDetalhe.set(null);
  }

  protected estadoLabel(estado: EstadoOperacionalLaboratorio): string {
    return formatEstadoOperacionalLabel(estado);
  }

  protected percentualLab(lab: LaboratorioPublicoResumo): number {
    return calcularPercentualOperacional(lab.equipamentosOperacionais, lab.equipamentosTotais);
  }

  protected progressBarClass(estado: EstadoOperacionalLaboratorio): string {
    switch (estado) {
      case 'INTERDITADO':
        return 'bg-rose-500';
      case 'MANUTENCAO_PARCIAL':
        return 'bg-amber-500';
      default:
        return 'bg-ifce-700';
    }
  }
}
