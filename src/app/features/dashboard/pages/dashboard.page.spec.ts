import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Chart } from 'chart.js';
import { vi } from 'vitest';
import { DashboardChartComponent } from '../components/dashboard-chart.component';
import { DashboardChartConfig, DashboardMetricasResponse } from '../dashboard.models';
import { DashboardPage } from './dashboard.page';

function buildMetricasFixture(
  overrides: Partial<DashboardMetricasResponse> = {},
): DashboardMetricasResponse {
  return {
    semDados: false,
    mensagemEstadoVazio: null,
    totalChamados: 18,
    chamadosAbertos: 4,
    chamadosEmAtendimento: 3,
    chamadosAguardandoInformacao: 1,
    chamadosConcluidos: 8,
    chamadosCancelados: 2,
    tmaMedioHoras: 14.5,
    tmaMedioSegundos: 52200,
    tempoTriagemMedioMinutos: 22.4,
    tempoTriagemMedioSegundos: 1344,
    mttrMedioHoras: 6.25,
    mttrMedioSegundos: 22500,
    tempoPausadoMedioHoras: 1.75,
    osFinalizadasCount: 6,
    chamadosConcluidosCount: 8,
    porStatus: [
      { chave: 'ABERTO', quantidade: 4 },
      { chave: 'EM_ATENDIMENTO', quantidade: 3 },
      { chave: 'AGUARDANDO_INFORMACAO', quantidade: 1 },
      { chave: 'CONCLUIDO', quantidade: 8 },
      { chave: 'CANCELADO', quantidade: 2 },
    ],
    porPrioridade: [
      { chave: 'CRITICA', quantidade: 3 },
      { chave: 'ALTA', quantidade: 6 },
      { chave: 'MEDIA', quantidade: 7 },
      { chave: 'BAIXA', quantidade: 2 },
    ],
    porCategoriaProblema: [
      { chave: 'HARDWARE', quantidade: 10 },
      { chave: 'REDE_INTERNET', quantidade: 5 },
      { chave: 'SOFTWARE', quantidade: 3 },
    ],
    porBloco: [
      {
        bloco: 'Bloco A',
        totalChamados: 11,
        abertos: 5,
        concluidos: 5,
        tmaMedioHoras: 12.0,
        mttrMedioHoras: 5.5,
      },
      {
        bloco: 'Bloco B',
        totalChamados: 7,
        abertos: 3,
        concluidos: 3,
        tmaMedioHoras: 18.2,
        mttrMedioHoras: 7.4,
      },
    ],
    serieTemporal: [
      { data: '2026-12-01', abertos: 5, concluidos: 3 },
      { data: '2026-12-05', abertos: 13, concluidos: 5 },
    ],
    ...overrides,
  };
}

function buildEmptyMetricasFixture(): DashboardMetricasResponse {
  return {
    semDados: true,
    mensagemEstadoVazio: 'Sem dados disponíveis para os filtros selecionados',
    totalChamados: 0,
    chamadosAbertos: 0,
    chamadosEmAtendimento: 0,
    chamadosAguardandoInformacao: 0,
    chamadosConcluidos: 0,
    chamadosCancelados: 0,
    tmaMedioHoras: 0,
    tmaMedioSegundos: 0,
    tempoTriagemMedioMinutos: 0,
    tempoTriagemMedioSegundos: 0,
    mttrMedioHoras: 0,
    mttrMedioSegundos: 0,
    tempoPausadoMedioHoras: 0,
    osFinalizadasCount: 0,
    chamadosConcluidosCount: 0,
    porStatus: [],
    porPrioridade: [],
    porCategoriaProblema: [],
    porBloco: [],
    serieTemporal: [],
  };
}

@Component({
  imports: [DashboardChartComponent],
  template: `<app-dashboard-chart title="Teste" [config]="cfg()" />`,
})
class ChartHostTestComponent {
  readonly cfg = signal<DashboardChartConfig>({
    type: 'bar',
    data: {
      labels: ['Bloco A'],
      datasets: [{ label: 'Chamados', data: [4] }],
    },
    options: { responsive: false, animation: false },
  });
}

describe('DashboardPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPage, ChartHostTestComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    httpMock.verify();
  });

  function flushInitialLoad(
    metricas: DashboardMetricasResponse = buildMetricasFixture(),
    filtros = {
      blocos: ['Bloco A', 'Bloco B'],
      categoriasEquipamentos: ['Desktop', 'Projetor'],
    },
  ): void {
    const filtrosReq = httpMock.expectOne('/api/v1/dashboard/filtros');
    expect(filtrosReq.request.method).toBe('GET');
    filtrosReq.flush(filtros);

    const metricasReq = httpMock.expectOne('/api/v1/dashboard/metricas?periodo=MENSAL');
    expect(metricasReq.request.method).toBe('GET');
    metricasReq.flush(metricas);
  }

  it('deve carregar filtros e métricas iniciais (MENSAL) exibindo telemetria sem códigos internos', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();

    flushInitialLoad();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Painel Gerencial de Laboratórios');
    expect(text).toContain('18');
    expect(text).toContain('14,50 h');
    expect(text).toContain('22,40 min');
    expect(text).toContain('6,25 h');
    expect(text).toContain('1,75 h');
    expect(text).toContain('8 chamados concluídos');
    expect(text).toContain('6 ordens finalizadas');

    expect(text).toContain('Evolução Temporal de Chamados');
    expect(text).toContain('Distribuição por Status');
    expect(text).toContain('Comparativo de TMA e MTTR por Bloco');
    expect(text).toContain('Distribuição por Prioridade');
    expect(text).toContain('Chamados por Categoria');
    expect(text).toContain('Bloco A');
    expect(text).toContain('Em Aberto (Ativos)');

    expect(text).not.toMatch(/\b(UC10|RF-20|RF-21|RNF-01)\b/);
  });

  it('deve renderizar sub-métricas zeradas sem NaN quando não houver chamados concluídos nem OS finalizadas', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();

    flushInitialLoad(
      buildMetricasFixture({
        totalChamados: 3,
        chamadosAbertos: 3,
        chamadosEmAtendimento: 0,
        chamadosAguardandoInformacao: 0,
        chamadosConcluidos: 0,
        chamadosCancelados: 0,
        tmaMedioHoras: 0,
        tmaMedioSegundos: 0,
        tempoTriagemMedioMinutos: 0,
        tempoTriagemMedioSegundos: 0,
        mttrMedioHoras: 0,
        mttrMedioSegundos: 0,
        tempoPausadoMedioHoras: 0,
        osFinalizadasCount: 0,
        chamadosConcluidosCount: 0,
      }),
    );
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('0,00 h');
    expect(text).toContain('0,00 min');
    expect(text).toContain('0 chamados concluídos');
    expect(text).toContain('0 ordens finalizadas');
    expect(text).not.toContain('NaN');
  });

  it('deve validar período PERSONALIZADO no cliente antes de consultar e omitir datas ao trocar período', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    flushInitialLoad();
    fixture.detectChanges();

    const periodoSelect = fixture.nativeElement.querySelector('#dash-periodo') as HTMLSelectElement;
    periodoSelect.value = 'PERSONALIZADO';
    periodoSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    httpMock.expectNone((req) => req.url.includes('/api/v1/dashboard/metricas'));

    const btnAtualizar = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Atualizar indicadores'),
    ) as HTMLButtonElement;
    btnAtualizar.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Informe as datas inicial e final para filtro personalizado.',
    );
    httpMock.expectNone((req) => req.url.includes('/api/v1/dashboard/metricas'));

    const dataInicioInput = fixture.nativeElement.querySelector(
      '#dash-data-inicio',
    ) as HTMLInputElement;
    const dataFimInput = fixture.nativeElement.querySelector('#dash-data-fim') as HTMLInputElement;

    dataInicioInput.value = '2026-12-10';
    dataInicioInput.dispatchEvent(new Event('input'));
    dataFimInput.value = '2026-12-01';
    dataFimInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'A data final deve ser igual ou posterior à data inicial.',
    );
    httpMock.expectNone((req) => req.url.includes('/api/v1/dashboard/metricas'));

    dataFimInput.value = '2026-12-20';
    dataFimInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const customReq = httpMock.expectOne(
      '/api/v1/dashboard/metricas?periodo=PERSONALIZADO&dataInicio=2026-12-10&dataFim=2026-12-20',
    );
    expect(customReq.request.method).toBe('GET');
    customReq.flush(buildMetricasFixture());
    fixture.detectChanges();

    periodoSelect.value = 'SEMANAL';
    periodoSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const semanalReq = httpMock.expectOne('/api/v1/dashboard/metricas?periodo=SEMANAL');
    expect(semanalReq.request.params.has('dataInicio')).toBe(false);
    expect(semanalReq.request.params.has('dataFim')).toBe(false);
    semanalReq.flush(buildMetricasFixture());
  });

  it('deve enviar filtros dimensionais sem strings vazias e limpar filtros corretamente', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    flushInitialLoad();
    fixture.detectChanges();

    const blocoSelect = fixture.nativeElement.querySelector('#dash-bloco') as HTMLSelectElement;
    blocoSelect.value = 'Bloco A';
    blocoSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const reqBloco = httpMock.expectOne(
      '/api/v1/dashboard/metricas?periodo=MENSAL&bloco=Bloco%20A',
    );
    expect(reqBloco.request.params.has('categoriaEquipamento')).toBe(false);
    expect(reqBloco.request.params.has('tipoChamado')).toBe(false);
    reqBloco.flush(buildMetricasFixture());
    fixture.detectChanges();

    const categoriaSelect = fixture.nativeElement.querySelector(
      '#dash-categoria',
    ) as HTMLSelectElement;
    categoriaSelect.value = 'Desktop';
    categoriaSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const reqCategoria = httpMock.expectOne(
      '/api/v1/dashboard/metricas?periodo=MENSAL&bloco=Bloco%20A&categoriaEquipamento=Desktop',
    );
    reqCategoria.flush(buildMetricasFixture());
    fixture.detectChanges();

    const tipoSelect = fixture.nativeElement.querySelector(
      '#dash-tipo-chamado',
    ) as HTMLSelectElement;
    tipoSelect.value = 'MANUTENCAO';
    tipoSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const reqTipo = httpMock.expectOne(
      '/api/v1/dashboard/metricas?periodo=MENSAL&bloco=Bloco%20A&categoriaEquipamento=Desktop&tipoChamado=MANUTENCAO',
    );
    reqTipo.flush(buildMetricasFixture());
    fixture.detectChanges();

    const btnLimpar = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Limpar filtros'),
    ) as HTMLButtonElement;
    btnLimpar.click();
    fixture.detectChanges();

    const resetReq = httpMock.expectOne('/api/v1/dashboard/metricas?periodo=MENSAL');
    resetReq.flush(buildMetricasFixture());
    fixture.detectChanges();

    expect(blocoSelect.value).toBe('');
    expect(categoriaSelect.value).toBe('');
    expect(tipoSelect.value).toBe('');
  });

  it('deve exibir estado vazio literal quando semDados for true e suprimir os gráficos mantendo filtros ativos', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    flushInitialLoad(buildEmptyMetricasFixture());
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Sem dados disponíveis para os filtros selecionados');
    expect(fixture.nativeElement.querySelectorAll('canvas').length).toBe(0);
    expect(fixture.nativeElement.querySelector('#dash-periodo')).not.toBeNull();
  });

  it('deve exibir alerta de erro ProblemDetail quando o backend responder HTTP 422', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/dashboard/filtros').flush({
      blocos: ['Bloco A'],
      categoriasEquipamentos: ['Desktop'],
    });
    httpMock.expectOne('/api/v1/dashboard/metricas?periodo=MENSAL').flush(
      {
        title: 'Regra de negócio violada',
        status: 422,
        detail: 'A data final deve ser igual ou posterior à data inicial.',
        code: 'PERIODO_INVALIDO',
      },
      { status: 422, statusText: 'Unprocessable Content' },
    );
    fixture.detectChanges();

    const alertEl = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alertEl).not.toBeNull();
    expect(alertEl.textContent).toContain(
      'A data final deve ser igual ou posterior à data inicial.',
    );
  });

  it('deve destruir instância Chart via DestroyRef ao desmontar DashboardChartComponent', () => {
    const contextCache = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
      contextId: string,
    ) {
      if (contextId !== '2d') {
        return null;
      }
      let cached = contextCache.get(this);
      if (!cached) {
        cached = createMinimalCanvas2dContext(this);
        contextCache.set(this, cached);
      }
      return cached;
    } as unknown as typeof HTMLCanvasElement.prototype.getContext);

    const destroySpy = vi.spyOn(Chart.prototype, 'destroy');

    const hostFixture = TestBed.createComponent(ChartHostTestComponent);
    hostFixture.detectChanges();

    hostFixture.componentInstance.cfg.set({
      type: 'doughnut',
      data: {
        labels: ['Concluído'],
        datasets: [{ label: 'Status', data: [2] }],
      },
      options: { responsive: false, animation: false },
    });
    hostFixture.detectChanges();

    expect(destroySpy).toHaveBeenCalledTimes(1);

    hostFixture.destroy();
    expect(destroySpy).toHaveBeenCalledTimes(2);
  });
});

function createMinimalCanvas2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const noop = (): void => {};
  return {
    canvas,
    save: noop,
    restore: noop,
    scale: noop,
    rotate: noop,
    translate: noop,
    transform: noop,
    setTransform: noop,
    resetTransform: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    bezierCurveTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    arcTo: noop,
    rect: noop,
    fill: noop,
    stroke: noop,
    clip: noop,
    fillText: noop,
    strokeText: noop,
    measureText: (text: string) => ({ width: text.length * 6 }),
    setLineDash: noop,
    getLineDash: () => [],
  } as unknown as CanvasRenderingContext2D;
}
