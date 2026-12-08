import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BaixaPecaModalComponent } from '../components/baixa-peca-modal.component';
import { OrdemServicoDetalhe } from '../ordem-servico.models';
import { OrdemServicoDetalhePage } from './ordem-servico-detalhe.page';

describe('OrdemServicoDetalhePage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrdemServicoDetalhePage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '10' }),
            },
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function buildOs(overrides: Partial<OrdemServicoDetalhe> = {}): OrdemServicoDetalhe {
    return {
      id: 10,
      idChamado: 5,
      protocoloChamado: 'CHM-20261208-009',
      categoriaProblema: 'HARDWARE',
      prioridadeChamado: 'ALTA',
      statusChamado: 'EM_ATENDIMENTO',
      descricaoChamado: 'Osciloscópio não liga.',
      idLaboratorio: 1,
      laboratorioNome: 'Lab Eletrônica',
      laboratorioBloco: 'Bloco C',
      laboratorioSala: '305',
      idEquipamento: 8,
      equipamentoPatrimonio: 'PAT-OSC-08',
      equipamentoTagInterna: null,
      equipamentoCategoria: 'Instrumentação',
      equipamentoModelo: 'Tektronix',
      equipamentoStatusOperacional: 'EM_MANUTENCAO',
      solicitanteNome: 'Docente João',
      docentePresenteNome: null,
      idTecnico: 3,
      tecnicoNome: 'Técnico Marcos',
      diagnosticoTecnico: null,
      statusReparo: 'EM_REPARO',
      dataInicio: '2026-12-08T10:00:00Z',
      pausaIniciadaEm: null,
      tempoPausadoSegundos: 0,
      tempoBrutoSegundos: 600,
      tempoPausadoTotalSegundos: 0,
      tempoLiquidoReparoSegundos: 600,
      dataFim: null,
      atualizadoEm: '2026-12-08T10:10:00Z',
      pausas: [],
      baixasPeca: [],
      ...overrides,
    };
  }

  function flushInitial(os: OrdemServicoDetalhe): void {
    httpMock.expectOne('/api/v1/ordens-servico/10').flush(os);
    httpMock
      .expectOne('/api/v1/pecas-estoque?page=0&size=200&incluirInativas=false')
      .flush({
        content: [
          {
            id: 4,
            codigoSku: 'FUS-5A',
            nomeDescricao: 'Fusível 5A 250V',
            categoria: 'Eletrônica',
            quantidadeDisponivel: 3,
            estoqueMinimo: 1,
            estoqueCritico: false,
            ativo: true,
            dataCadastro: '2026-12-08T08:00:00Z',
            atualizadoEm: '2026-12-08T08:00:00Z',
            excluidoEm: null,
          },
        ],
        page: 0,
        size: 200,
        totalElements: 1,
        totalPages: 1,
      });
  }

  it('deve executar pausa UC08-E1, retomar reparo e exibir métricas MTTR', () => {
    const fixture = TestBed.createComponent(OrdemServicoDetalhePage);
    fixture.detectChanges();
    flushInitial(buildOs());
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('OS #10');
    expect(fixture.nativeElement.textContent).toContain('10m 00s');

    const motivoInput = fixture.nativeElement.querySelector('#os-motivo-pausa') as HTMLInputElement;
    motivoInput.value = 'Aguardando fusível 5A';
    motivoInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const btnPausar = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Pausar (Aguardando Peça)'),
    ) as HTMLButtonElement;
    btnPausar.click();

    const pausarReq = httpMock.expectOne('/api/v1/ordens-servico/10/pausar');
    expect(pausarReq.request.body).toEqual({ motivo: 'Aguardando fusível 5A' });
    pausarReq.flush(
      buildOs({
        statusReparo: 'AGUARDANDO_PECA',
        pausaIniciadaEm: '2026-12-08T10:10:00Z',
        pausas: [
          {
            id: 1,
            idOs: 10,
            motivo: 'Aguardando fusível 5A',
            inicioPausa: '2026-12-08T10:10:00Z',
            fimPausa: null,
            duracaoSegundos: 0,
          },
        ],
      }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Relógio de MTTR pausado');

    const btnRetomar = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Retomar Reparo'),
    ) as HTMLButtonElement;
    btnRetomar.click();

    const retomarReq = httpMock.expectOne('/api/v1/ordens-servico/10/retomar');
    retomarReq.flush(
      buildOs({
        statusReparo: 'EM_REPARO',
        tempoPausadoSegundos: 120,
        tempoBrutoSegundos: 720,
        tempoPausadoTotalSegundos: 120,
        tempoLiquidoReparoSegundos: 600,
        pausas: [
          {
            id: 1,
            idOs: 10,
            motivo: 'Aguardando fusível 5A',
            inicioPausa: '2026-12-08T10:10:00Z',
            fimPausa: '2026-12-08T10:12:00Z',
            duracaoSegundos: 120,
          },
        ],
      }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('2m 00s');
    expect(fixture.nativeElement.textContent).toContain('12m 00s');
  });

  it('deve registrar baixa de peça, exibir erro UC08-E2 sem diagnóstico e encerrar OS', () => {
    const fixture = TestBed.createComponent(OrdemServicoDetalhePage);
    fixture.detectChanges();
    flushInitial(buildOs());
    fixture.detectChanges();

    const modal = fixture.debugElement.query(By.directive(BaixaPecaModalComponent))
      .componentInstance as BaixaPecaModalComponent;
    modal.submitForm.emit({ idPeca: 4, descricaoPeca: null, quantidade: 2 });

    const baixaReq = httpMock.expectOne('/api/v1/ordens-servico/10/baixas-peca');
    expect(baixaReq.request.body).toEqual({ idPeca: 4, descricaoPeca: null, quantidade: 2 });
    baixaReq.flush(
      buildOs({
        baixasPeca: [
          {
            id: 99,
            idOs: 10,
            idPeca: 4,
            codigoSku: 'FUS-5A',
            descricaoPeca: 'Fusível 5A 250V',
            quantidade: 2,
            dataBaixa: '2026-12-08T10:15:00Z',
          },
        ],
      }),
    );
    httpMock
      .expectOne('/api/v1/pecas-estoque?page=0&size=200&incluirInativas=false')
      .flush({ content: [], page: 0, size: 200, totalElements: 0, totalPages: 0 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('FUS-5A');
    expect(fixture.nativeElement.textContent).toContain('Fusível 5A 250V');

    const btnEncerrar = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Encerrar Ordem de Serviço'),
    ) as HTMLButtonElement;
    btnEncerrar.click();

    const errReq = httpMock.expectOne('/api/v1/ordens-servico/10/encerrar');
    errReq.flush(
      {
        title: 'Regra de negócio',
        status: 422,
        detail: 'Campo Obrigatório: O registro de diagnóstico técnico deve ser preenchido',
        code: 'DIAGNOSTICO_OBRIGATORIO',
      },
      { status: 422, statusText: 'Unprocessable Content' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Campo Obrigatório: O registro de diagnóstico técnico deve ser preenchido',
    );

    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Substituído fusível e validado funcionamento.';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    btnEncerrar.click();
    const okReq = httpMock.expectOne('/api/v1/ordens-servico/10/encerrar');
    expect(okReq.request.body).toEqual({
      diagnosticoTecnico: 'Substituído fusível e validado funcionamento.',
    });
    okReq.flush(
      buildOs({
        diagnosticoTecnico: 'Substituído fusível e validado funcionamento.',
        statusReparo: 'FINALIZADO',
        statusChamado: 'CONCLUIDO',
        equipamentoStatusOperacional: 'OPERACIONAL',
        dataFim: '2026-12-08T10:30:00Z',
      }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Finalizado');
    expect(fixture.nativeElement.textContent).toContain('Concluído');
    expect(fixture.nativeElement.textContent).toContain('Operacional');
  });
});
