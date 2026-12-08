import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { extractProblemDetail } from '../../../shared/models/api.models';
import { DashboardChartComponent } from '../components/dashboard-chart.component';
import {
  CATEGORIA_PROBLEMA_LABELS,
  DashboardChartConfig,
  DashboardFiltrosResponse,
  DashboardMetricasResponse,
  PERIODO_OPTIONS,
  PRIORIDADE_LABELS,
  PeriodoDashboard,
  STATUS_CHAMADO_LABELS,
  TIPO_CHAMADO_OPTIONS,
  TipoChamadoDashboard,
  formatarDataCurta,
  formatarHoras,
  formatarInteiro,
  formatarMinutos,
  resolveDashboardLabel,
} from '../dashboard.models';
import { DashboardService } from '../dashboard.service';

const EMPTY_STATE_MESSAGE = 'Sem dados disponíveis para os filtros selecionados';

@Component({
  selector: 'app-dashboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DashboardChartComponent],
  template: `
    <div class="space-y-6">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Painel Gerencial de Laboratórios
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Telemetria consolidada de chamados, tempo médio de atendimento e eficiência de reparo.
          </p>
        </div>

        <button
          type="button"
          [disabled]="loading()"
          (click)="applyFilters()"
          class="inline-flex items-center justify-center rounded-lg bg-ifce-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-ifce-800 disabled:opacity-50"
        >
          @if (loading()) {
            Atualizando...
          } @else {
            Atualizar indicadores
          }
        </button>
      </header>

      <section
        aria-label="Filtros do painel gerencial"
        class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label for="dash-periodo" class="block text-xs font-semibold uppercase text-slate-500">
              Período
            </label>
            <select
              id="dash-periodo"
              [value]="periodo()"
              (change)="onPeriodoChange($event)"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            >
              @for (opt of periodoOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>

          <div>
            <label for="dash-bloco" class="block text-xs font-semibold uppercase text-slate-500">
              Bloco
            </label>
            <select
              id="dash-bloco"
              [value]="bloco()"
              (change)="onBlocoChange($event)"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            >
              <option value="">Todos os blocos</option>
              @for (item of filtros().blocos; track item) {
                <option [value]="item">{{ item }}</option>
              }
            </select>
          </div>

          <div>
            <label
              for="dash-categoria"
              class="block text-xs font-semibold uppercase text-slate-500"
            >
              Categoria de Equipamento
            </label>
            <select
              id="dash-categoria"
              [value]="categoriaEquipamento()"
              (change)="onCategoriaChange($event)"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            >
              <option value="">Todas as categorias</option>
              @for (item of filtros().categoriasEquipamentos; track item) {
                <option [value]="item">{{ item }}</option>
              }
            </select>
          </div>

          <div>
            <label
              for="dash-tipo-chamado"
              class="block text-xs font-semibold uppercase text-slate-500"
            >
              Tipo de Chamado
            </label>
            <select
              id="dash-tipo-chamado"
              [value]="tipoChamado()"
              (change)="onTipoChamadoChange($event)"
              class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
            >
              <option value="">Todos os tipos</option>
              @for (opt of tipoChamadoOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>
        </div>

        @if (periodo() === 'PERSONALIZADO') {
          <div class="mt-3 grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                for="dash-data-inicio"
                class="block text-xs font-semibold uppercase text-slate-500"
              >
                Data inicial
              </label>
              <input
                id="dash-data-inicio"
                type="date"
                [value]="dataInicio()"
                (input)="onDataInicioChange($event)"
                (change)="onDataInicioChange($event)"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                for="dash-data-fim"
                class="block text-xs font-semibold uppercase text-slate-500"
              >
                Data final
              </label>
              <input
                id="dash-data-fim"
                type="date"
                [value]="dataFim()"
                (input)="onDataFimChange($event)"
                (change)="onDataFimChange($event)"
                class="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-ifce-700 focus:outline-none"
              />
            </div>

            <div class="flex items-end sm:col-span-2">
              @if (dateValidationError()) {
                <p
                  role="alert"
                  class="w-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                >
                  {{ dateValidationError() }}
                </p>
              } @else if (!dataInicio() || !dataFim()) {
                <p class="text-xs text-slate-500">
                  Selecione as datas inicial e final para consultar o intervalo desejado.
                </p>
              }
            </div>
          </div>
        }

        <div
          class="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3"
        >
          <button
            type="button"
            (click)="clearFilters()"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Limpar filtros
          </button>
        </div>
      </section>

      @if (loadError()) {
        <div
          role="alert"
          class="flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{{ loadError() }}</span>
          <button
            type="button"
            (click)="applyFilters()"
            class="self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 sm:self-auto"
          >
            Tentar novamente
          </button>
        </div>
      }

      @if (loading() && !metricas()) {
        <section
          class="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-xs"
        >
          Carregando indicadores operacionais...
        </section>
      } @else if (metricas(); as m) {
        @if (m.semDados) {
          <section
            role="status"
            class="rounded-2xl border border-slate-200 border-t-2 border-t-ifce-700 bg-white p-10 text-center shadow-xs"
          >
            <p class="text-base font-semibold text-slate-900">
              {{ m.mensagemEstadoVazio || emptyStateMessage }}
            </p>
            <p class="mt-1 text-sm text-slate-600">
              Ajuste o período ou os critérios dimensionais acima para visualizar os dados.
            </p>
            <div class="mt-4">
              <button
                type="button"
                (click)="clearFilters()"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Restaurar filtros padrão
              </button>
            </div>
          </section>
        } @else {
          <section
            aria-label="Telemetria operacional consolidada"
            class="overflow-hidden rounded-2xl border border-slate-200 border-t-2 border-t-ifce-700 bg-white shadow-xs"
          >
            <div
              class="grid grid-cols-2 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x lg:grid-cols-6 lg:divide-y-0"
            >
              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total de Chamados
                </p>
                <p class="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                  {{ formatInteiro(m.totalChamados) }}
                </p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Abertos</p>
                <p class="mt-1.5 text-2xl font-bold tabular-nums text-ifce-700">
                  {{ formatInteiro(m.chamadosAbertos) }}
                </p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Em Atendimento
                </p>
                <p class="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                  {{ formatInteiro(m.chamadosEmAtendimento) }}
                </p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Aguardando Informação
                </p>
                <p class="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                  {{ formatInteiro(m.chamadosAguardandoInformacao) }}
                </p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Concluídos
                </p>
                <p class="mt-1.5 text-2xl font-bold tabular-nums text-emerald-700">
                  {{ formatInteiro(m.chamadosConcluidos) }}
                </p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Cancelados
                </p>
                <p class="mt-1.5 text-2xl font-bold tabular-nums text-slate-600">
                  {{ formatInteiro(m.chamadosCancelados) }}
                </p>
              </div>
            </div>

            <div
              class="grid divide-y divide-slate-200 border-t border-slate-200 bg-slate-50/50 sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0"
            >
              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  TMA Médio
                </p>
                <p class="mt-1 text-xl font-bold tabular-nums text-slate-900">
                  {{ formatHoras(m.tmaMedioHoras) }}
                </p>
                <p class="mt-1 text-xs tabular-nums text-slate-500">
                  {{ formatInteiro(m.chamadosConcluidosCount) }} chamados concluídos • abertura até
                  conclusão
                </p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Tempo Médio de Triagem
                </p>
                <p class="mt-1 text-xl font-bold tabular-nums text-slate-900">
                  {{ formatMinutos(m.tempoTriagemMedioMinutos) }}
                </p>
                <p class="mt-1 text-xs text-slate-500">Média entre abertura do chamado e triagem</p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  MTTR Líquido Médio
                </p>
                <p class="mt-1 text-xl font-bold tabular-nums text-ifce-700">
                  {{ formatHoras(m.mttrMedioHoras) }}
                </p>
                <p class="mt-1 text-xs tabular-nums text-slate-500">
                  {{ formatInteiro(m.osFinalizadasCount) }} ordens finalizadas • descontadas as
                  pausas
                </p>
              </div>

              <div class="p-4">
                <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Tempo Pausado Médio
                </p>
                <p class="mt-1 text-xl font-bold tabular-nums text-slate-900">
                  {{ formatHoras(m.tempoPausadoMedioHoras) }}
                </p>
                <p class="mt-1 text-xs text-slate-500">
                  Espera por peça deduzida do tempo de reparo
                </p>
              </div>
            </div>
          </section>

          <section
            aria-label="Gráficos comparativos de chamados e reparos"
            class="grid gap-6 lg:grid-cols-12"
          >
            @if (serieTemporalChartConfig(); as serieCfg) {
              <div class="lg:col-span-7">
                <app-dashboard-chart
                  title="Evolução Temporal de Chamados"
                  subtitle="Chamados abertos e concluídos por data de abertura no período"
                  [config]="serieCfg"
                  heightClass="h-72"
                />
              </div>
            }

            @if (porStatusChartConfig(); as statusCfg) {
              <div class="lg:col-span-5">
                <app-dashboard-chart
                  title="Distribuição por Status"
                  subtitle="Proporção atual dos chamados conforme situação"
                  [config]="statusCfg"
                  heightClass="h-72"
                />
              </div>
            }

            @if (porBlocoChartConfig(); as blocoCfg) {
              <div class="lg:col-span-6">
                <app-dashboard-chart
                  title="Comparativo de TMA e MTTR por Bloco"
                  subtitle="Tempo médio de atendimento versus tempo líquido de reparo (em horas)"
                  [config]="blocoCfg"
                  heightClass="h-72"
                />
              </div>
            }

            @if (porPrioridadeChartConfig(); as prioridadeCfg) {
              <div class="lg:col-span-3">
                <app-dashboard-chart
                  title="Distribuição por Prioridade"
                  subtitle="Volume por criticidade"
                  [config]="prioridadeCfg"
                  heightClass="h-72"
                />
              </div>
            }

            @if (porCategoriaChartConfig(); as categoriaCfg) {
              <div class="lg:col-span-3">
                <app-dashboard-chart
                  title="Chamados por Categoria"
                  subtitle="Classificação dos problemas"
                  [config]="categoriaCfg"
                  heightClass="h-72"
                />
              </div>
            }
          </section>

          @if (m.porBloco.length > 0) {
            <section
              aria-label="Desempenho operacional por bloco"
              class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div class="border-b border-slate-200 px-5 py-3.5">
                <h2 class="text-sm font-semibold text-slate-900">
                  Desempenho Operacional por Bloco
                </h2>
                <p class="mt-0.5 text-xs text-slate-500">
                  Comparativo de volume e indicadores médios por unidade física (em aberto inclui
                  chamados em atendimento ou aguardando informação).
                </p>
              </div>

              <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead
                    class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    <tr>
                      <th scope="col" class="px-4 py-3">Bloco</th>
                      <th scope="col" class="px-4 py-3 text-right">Total</th>
                      <th scope="col" class="px-4 py-3 text-right">Em Aberto (Ativos)</th>
                      <th scope="col" class="px-4 py-3 text-right">Concluídos</th>
                      <th scope="col" class="px-4 py-3 text-right">TMA Médio</th>
                      <th scope="col" class="px-4 py-3 text-right">MTTR Líquido</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    @for (item of m.porBloco; track item.bloco) {
                      <tr class="hover:bg-slate-50/70">
                        <td class="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                          {{ item.bloco }}
                        </td>
                        <td
                          class="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-800"
                        >
                          {{ formatInteiro(item.totalChamados) }}
                        </td>
                        <td
                          class="whitespace-nowrap px-4 py-3 text-right tabular-nums text-amber-700"
                        >
                          {{ formatInteiro(item.abertos) }}
                        </td>
                        <td
                          class="whitespace-nowrap px-4 py-3 text-right tabular-nums text-emerald-700"
                        >
                          {{ formatInteiro(item.concluidos) }}
                        </td>
                        <td
                          class="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700"
                        >
                          {{ formatHoras(item.tmaMedioHoras) }}
                        </td>
                        <td
                          class="whitespace-nowrap px-4 py-3 text-right tabular-nums font-semibold text-ifce-700"
                        >
                          {{ formatHoras(item.mttrMedioHoras) }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          }
        }
      }
    </div>
  `,
})
export class DashboardPage implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  protected readonly periodoOptions = PERIODO_OPTIONS;
  protected readonly tipoChamadoOptions = TIPO_CHAMADO_OPTIONS;
  protected readonly emptyStateMessage = EMPTY_STATE_MESSAGE;

  protected readonly periodo = signal<PeriodoDashboard>('MENSAL');
  protected readonly dataInicio = signal('');
  protected readonly dataFim = signal('');
  protected readonly bloco = signal('');
  protected readonly categoriaEquipamento = signal('');
  protected readonly tipoChamado = signal<TipoChamadoDashboard | ''>('');
  protected readonly customDateTouched = signal(false);

  protected readonly filtros = signal<DashboardFiltrosResponse>({
    blocos: [],
    categoriasEquipamentos: [],
  });
  protected readonly metricas = signal<DashboardMetricasResponse | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly dateValidationError = computed<string | null>(() => {
    if (this.periodo() !== 'PERSONALIZADO') {
      return null;
    }
    const inicio = this.dataInicio().trim();
    const fim = this.dataFim().trim();
    if (inicio && fim && fim < inicio) {
      return 'A data final deve ser igual ou posterior à data inicial.';
    }
    if (this.customDateTouched() && (!inicio || !fim)) {
      return 'Informe as datas inicial e final para filtro personalizado.';
    }
    return null;
  });

  protected readonly serieTemporalChartConfig = computed<DashboardChartConfig | null>(() => {
    const m = this.metricas();
    if (!m || m.semDados || m.serieTemporal.length === 0) {
      return null;
    }
    return {
      type: 'line',
      data: {
        labels: m.serieTemporal.map((item) => formatarDataCurta(item.data)),
        datasets: [
          {
            label: 'Abertos',
            data: m.serieTemporal.map((item) => item.abertos),
            borderColor: '#006837',
            backgroundColor: 'rgba(0, 104, 55, 0.10)',
            tension: 0.25,
            fill: true,
            pointRadius: 3,
          },
          {
            label: 'Concluídos',
            data: m.serieTemporal.map((item) => item.concluidos),
            borderColor: '#0284c7',
            backgroundColor: 'rgba(2, 132, 199, 0.08)',
            tension: 0.25,
            fill: false,
            pointRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    };
  });

  protected readonly porBlocoChartConfig = computed<DashboardChartConfig | null>(() => {
    const m = this.metricas();
    if (!m || m.semDados || m.porBloco.length === 0) {
      return null;
    }
    return {
      type: 'bar',
      data: {
        labels: m.porBloco.map((item) => item.bloco),
        datasets: [
          {
            label: 'TMA Médio (h)',
            data: m.porBloco.map((item) => item.tmaMedioHoras),
            backgroundColor: '#006837',
            borderRadius: 4,
          },
          {
            label: 'MTTR Líquido (h)',
            data: m.porBloco.map((item) => item.mttrMedioHoras),
            backgroundColor: '#0f766e',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
        scales: {
          y: {
            beginAtZero: true,
          },
        },
      },
    };
  });

  protected readonly porStatusChartConfig = computed<DashboardChartConfig | null>(() => {
    const m = this.metricas();
    if (!m || m.semDados || m.porStatus.length === 0) {
      return null;
    }
    return {
      type: 'doughnut',
      data: {
        labels: m.porStatus.map((item) => resolveDashboardLabel(STATUS_CHAMADO_LABELS, item.chave)),
        datasets: [
          {
            label: 'Chamados',
            data: m.porStatus.map((item) => item.quantidade),
            backgroundColor: ['#d97706', '#0284c7', '#7c3aed', '#006837', '#64748b'],
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'bottom' },
        },
      },
    };
  });

  protected readonly porPrioridadeChartConfig = computed<DashboardChartConfig | null>(() => {
    const m = this.metricas();
    if (!m || m.semDados || m.porPrioridade.length === 0) {
      return null;
    }
    return {
      type: 'bar',
      data: {
        labels: m.porPrioridade.map((item) => resolveDashboardLabel(PRIORIDADE_LABELS, item.chave)),
        datasets: [
          {
            label: 'Chamados',
            data: m.porPrioridade.map((item) => item.quantidade),
            backgroundColor: '#045530',
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    };
  });

  protected readonly porCategoriaChartConfig = computed<DashboardChartConfig | null>(() => {
    const m = this.metricas();
    if (!m || m.semDados || m.porCategoriaProblema.length === 0) {
      return null;
    }
    return {
      type: 'bar',
      data: {
        labels: m.porCategoriaProblema.map((item) =>
          resolveDashboardLabel(CATEGORIA_PROBLEMA_LABELS, item.chave),
        ),
        datasets: [
          {
            label: 'Chamados',
            data: m.porCategoriaProblema.map((item) => item.quantidade),
            backgroundColor: '#048c50',
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { precision: 0 },
          },
        },
      },
    };
  });

  ngOnInit(): void {
    this.loadFiltros();
    this.loadMetricas();
  }

  protected onPeriodoChange(event: Event): void {
    const nextPeriodo = (event.target as HTMLSelectElement).value as PeriodoDashboard;
    this.periodo.set(nextPeriodo);

    if (nextPeriodo === 'PERSONALIZADO') {
      this.customDateTouched.set(false);
      this.loadError.set(null);
      const inicio = this.dataInicio().trim();
      const fim = this.dataFim().trim();
      if (inicio && fim && fim >= inicio) {
        this.loadMetricas();
      }
      return;
    }

    this.customDateTouched.set(false);
    this.loadMetricas();
  }

  protected onDataInicioChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value === this.dataInicio()) {
      return;
    }
    this.dataInicio.set(value);
    this.handleCustomDateUpdate();
  }

  protected onDataFimChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value === this.dataFim()) {
      return;
    }
    this.dataFim.set(value);
    this.handleCustomDateUpdate();
  }

  protected onBlocoChange(event: Event): void {
    this.bloco.set((event.target as HTMLSelectElement).value);
    this.loadMetricasIfValid();
  }

  protected onCategoriaChange(event: Event): void {
    this.categoriaEquipamento.set((event.target as HTMLSelectElement).value);
    this.loadMetricasIfValid();
  }

  protected onTipoChamadoChange(event: Event): void {
    this.tipoChamado.set((event.target as HTMLSelectElement).value as TipoChamadoDashboard | '');
    this.loadMetricasIfValid();
  }

  protected applyFilters(): void {
    if (this.periodo() === 'PERSONALIZADO') {
      this.customDateTouched.set(true);
    }
    this.loadMetricas();
  }

  protected clearFilters(): void {
    this.periodo.set('MENSAL');
    this.dataInicio.set('');
    this.dataFim.set('');
    this.bloco.set('');
    this.categoriaEquipamento.set('');
    this.tipoChamado.set('');
    this.customDateTouched.set(false);
    this.loadError.set(null);
    this.loadMetricas();
  }

  protected formatInteiro(valor: number): string {
    return formatarInteiro(valor);
  }

  protected formatHoras(valor: number): string {
    return formatarHoras(valor);
  }

  protected formatMinutos(valor: number): string {
    return formatarMinutos(valor);
  }

  private handleCustomDateUpdate(): void {
    const inicio = this.dataInicio().trim();
    const fim = this.dataFim().trim();
    if (!inicio || !fim) {
      return;
    }
    this.customDateTouched.set(true);
    if (fim < inicio) {
      return;
    }
    this.loadMetricas();
  }

  private loadMetricasIfValid(): void {
    if (this.periodo() === 'PERSONALIZADO') {
      const inicio = this.dataInicio().trim();
      const fim = this.dataFim().trim();
      if (!inicio || !fim || fim < inicio) {
        return;
      }
    }
    this.loadMetricas();
  }

  private loadFiltros(): void {
    this.dashboardService.listarFiltros().subscribe({
      next: (res) => {
        this.filtros.set(res);
      },
      error: () => {
        // Falha não-bloqueante ao carregar listas auxiliares de filtro; mantém opções padrão.
      },
    });
  }

  private loadMetricas(): void {
    if (this.periodo() === 'PERSONALIZADO') {
      const inicio = this.dataInicio().trim();
      const fim = this.dataFim().trim();
      if (!inicio || !fim || fim < inicio) {
        this.customDateTouched.set(true);
        return;
      }
    }

    this.loading.set(true);
    this.loadError.set(null);

    this.dashboardService
      .consultarMetricas({
        periodo: this.periodo(),
        dataInicio: this.dataInicio(),
        dataFim: this.dataFim(),
        bloco: this.bloco(),
        categoriaEquipamento: this.categoriaEquipamento(),
        tipoChamado: this.tipoChamado(),
      })
      .subscribe({
        next: (res) => {
          this.metricas.set(res);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const problem = extractProblemDetail(err);
          this.loadError.set(
            problem.detail || 'Não foi possível carregar os indicadores do painel.',
          );
          this.loading.set(false);
        },
      });
  }
}
