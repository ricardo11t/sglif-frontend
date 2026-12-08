import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PerfilAcesso } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { LaboratorioOpcao, SolicitacaoAcessoItem } from '../solicitacao-acesso.models';
import { SolicitacoesAcessoListPage } from './solicitacoes-acesso-list.page';

describe('SolicitacoesAcessoListPage', () => {
  let httpMock: HttpTestingController;
  const perfilSignal = signal<PerfilAcesso | null>('DOCENTE');

  const sampleLabs: LaboratorioOpcao[] = [
    {
      id: 1,
      nomeIdentificacao: 'Lab Redes 01',
      bloco: 'Bloco B',
      sala: '201',
      statusLaboratorio: 'ATIVO',
      vinculadoAoDocente: false,
    },
    {
      id: 2,
      nomeIdentificacao: 'Lab Hardware 02',
      bloco: 'Bloco C',
      sala: '105',
      statusLaboratorio: 'ATIVO',
      vinculadoAoDocente: true,
    },
  ];

  function makeSolicitacao(overrides: Partial<SolicitacaoAcessoItem> = {}): SolicitacaoAcessoItem {
    return {
      id: 10,
      protocolo: 'CHM-20261208-010',
      statusChamado: 'ABERTO',
      idSolicitante: 42,
      solicitanteNome: 'Prof. Ana Lima',
      solicitanteMatricula: '1234567',
      solicitanteEmail: 'ana.lima@ifce.edu.br',
      idLaboratorio: 1,
      laboratorioNome: 'Lab Redes 01',
      laboratorioBloco: 'Bloco B',
      laboratorioSala: '201',
      periodoAcessoInicio: '2026-12-10',
      periodoAcessoFim: '2026-12-20',
      justificativa: 'Reposição de aula prática de redes.',
      motivoDecisao: null,
      dataAbertura: '2026-12-08T14:00:00Z',
      dataFechamento: null,
      atualizadoEm: '2026-12-08T14:00:00Z',
      ...overrides,
    };
  }

  beforeEach(async () => {
    perfilSignal.set('DOCENTE');

    await TestBed.configureTestingModule({
      imports: [SolicitacoesAcessoListPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            perfil: perfilSignal.asReadonly(),
            hasAnyRole: (roles: readonly PerfilAcesso[]) => {
              const current = perfilSignal();
              return current !== null && roles.includes(current);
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

  function flushInitialLoads(
    items: SolicitacaoAcessoItem[] = [],
    labs: LaboratorioOpcao[] = sampleLabs,
  ): void {
    httpMock.expectOne('/api/v1/laboratorios?status=ATIVO&page=0&size=100').flush({
      content: labs,
      page: 0,
      size: 100,
      totalElements: labs.length,
      totalPages: labs.length > 0 ? 1 : 0,
    });

    httpMock.expectOne('/api/v1/solicitacoes-acesso?page=0&size=15').flush({
      content: items,
      page: 0,
      size: 15,
      totalElements: items.length,
      totalPages: items.length > 0 ? 1 : 0,
    });
  }

  function findButton(root: HTMLElement, text: string): HTMLButtonElement {
    const btn = Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(text),
    );
    if (!btn) {
      throw new Error(`Botão "${text}" não encontrado.`);
    }
    return btn;
  }

  it('deve permitir criação de solicitação por DOCENTE e formatar datas sem deslocamento de fuso', async () => {
    const fixture = TestBed.createComponent(SolicitacoesAcessoListPage);
    fixture.detectChanges();
    flushInitialLoads([]);
    fixture.detectChanges();
    await fixture.whenStable();

    const btnNova = findButton(fixture.nativeElement, '+ Nova Solicitação');
    btnNova.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const labSelect = fixture.nativeElement.querySelector('#sol-lab') as HTMLSelectElement;
    expect(labSelect.textContent).toContain('(Vínculo ativo)');
    labSelect.value = '1';
    labSelect.dispatchEvent(new Event('change'));

    const inicioInput = fixture.nativeElement.querySelector('#sol-inicio') as HTMLInputElement;
    inicioInput.value = '2026-12-10';
    inicioInput.dispatchEvent(new Event('input'));

    const fimInput = fixture.nativeElement.querySelector('#sol-fim') as HTMLInputElement;
    fimInput.value = '2026-12-20';
    fimInput.dispatchEvent(new Event('input'));

    const justificativaInput = fixture.nativeElement.querySelector(
      '#sol-justificativa',
    ) as HTMLTextAreaElement;
    justificativaInput.value = '  Aula prática de roteamento.  ';
    justificativaInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    const postReq = httpMock.expectOne('/api/v1/solicitacoes-acesso');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      idLaboratorio: 1,
      periodoAcessoInicio: '2026-12-10',
      periodoAcessoFim: '2026-12-20',
      justificativa: 'Aula prática de roteamento.',
    });

    const criada = makeSolicitacao({ justificativa: 'Aula prática de roteamento.' });
    postReq.flush(criada, { status: 201, statusText: 'Created' });

    httpMock.expectOne('/api/v1/solicitacoes-acesso?page=0&size=15').flush({
      content: [criada],
      page: 0,
      size: 15,
      totalElements: 1,
      totalPages: 1,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const pageText = fixture.nativeElement.textContent as string;
    expect(fixture.nativeElement.querySelector('#nova-solicitacao-title')).toBeNull();
    expect(pageText).toContain('CHM-20261208-010');
    expect(pageText).toContain('10/12/2026');
    expect(pageText).toContain('20/12/2026');
    expect(pageText).toContain('Pendente');
  });

  it('deve validar no cliente quando data final for anterior à data inicial sem disparar POST', async () => {
    const fixture = TestBed.createComponent(SolicitacoesAcessoListPage);
    fixture.detectChanges();
    flushInitialLoads([]);
    fixture.detectChanges();
    await fixture.whenStable();

    findButton(fixture.nativeElement, '+ Nova Solicitação').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const labSelect = fixture.nativeElement.querySelector('#sol-lab') as HTMLSelectElement;
    labSelect.value = '1';
    labSelect.dispatchEvent(new Event('change'));

    const inicioInput = fixture.nativeElement.querySelector('#sol-inicio') as HTMLInputElement;
    inicioInput.value = '2026-12-20';
    inicioInput.dispatchEvent(new Event('input'));

    const fimInput = fixture.nativeElement.querySelector('#sol-fim') as HTMLInputElement;
    fimInput.value = '2026-12-10';
    fimInput.dispatchEvent(new Event('input'));

    const justificativaInput = fixture.nativeElement.querySelector(
      '#sol-justificativa',
    ) as HTMLTextAreaElement;
    justificativaInput.value = 'Reposição de aula.';
    justificativaInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    httpMock.expectNone('/api/v1/solicitacoes-acesso');
    expect(fixture.nativeElement.textContent).toContain(
      'Data final de acesso deve ser igual ou posterior à data inicial.',
    );
  });

  it('deve exibir erro 422 de solicitação duplicada no alerta do modal mantendo-o aberto', async () => {
    const fixture = TestBed.createComponent(SolicitacoesAcessoListPage);
    fixture.detectChanges();
    flushInitialLoads([]);
    fixture.detectChanges();
    await fixture.whenStable();

    findButton(fixture.nativeElement, '+ Nova Solicitação').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const labSelect = fixture.nativeElement.querySelector('#sol-lab') as HTMLSelectElement;
    labSelect.value = '1';
    labSelect.dispatchEvent(new Event('change'));

    const inicioInput = fixture.nativeElement.querySelector('#sol-inicio') as HTMLInputElement;
    inicioInput.value = '2026-12-10';
    inicioInput.dispatchEvent(new Event('input'));

    const fimInput = fixture.nativeElement.querySelector('#sol-fim') as HTMLInputElement;
    fimInput.value = '2026-12-15';
    fimInput.dispatchEvent(new Event('input'));

    const justificativaInput = fixture.nativeElement.querySelector(
      '#sol-justificativa',
    ) as HTMLTextAreaElement;
    justificativaInput.value = 'Projeto de extensão.';
    justificativaInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();

    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    const postReq = httpMock.expectOne('/api/v1/solicitacoes-acesso');
    const mensagemDuplicada =
      'Você já possui uma solicitação em andamento para este laboratório (Protocolo #CHM-20261208-001)';
    postReq.flush(
      {
        title: 'Regra de negócio violada',
        status: 422,
        detail: mensagemDuplicada,
        code: 'SOLICITACAO_ACESSO_DUPLICADA',
      },
      { status: 422, statusText: 'Unprocessable Content' },
    );
    fixture.detectChanges();
    await fixture.whenStable();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alert?.textContent).toContain(mensagemDuplicada);
    expect(fixture.nativeElement.querySelector('#nova-solicitacao-title')).not.toBeNull();
  });

  it('deve permitir cancelamento por DOCENTE apenas em solicitações abertas com motivo não vazio', async () => {
    const aberta = makeSolicitacao({
      id: 10,
      protocolo: 'CHM-20261208-010',
      statusChamado: 'ABERTO',
    });
    const concluida = makeSolicitacao({
      id: 11,
      protocolo: 'CHM-20261208-011',
      statusChamado: 'CONCLUIDO',
    });

    const fixture = TestBed.createComponent(SolicitacoesAcessoListPage);
    fixture.detectChanges();
    flushInitialLoads([aberta, concluida]);
    fixture.detectChanges();
    await fixture.whenStable();

    const cancelarBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b) =>
      (b as HTMLButtonElement).textContent?.includes('Cancelar'),
    ) as HTMLButtonElement[];
    expect(cancelarBtns.length).toBe(1);

    cancelarBtns[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    const motivoInput = fixture.nativeElement.querySelector(
      '#decisao-motivo',
    ) as HTMLTextAreaElement;
    motivoInput.value = '   ';
    motivoInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    httpMock.expectNone('/api/v1/solicitacoes-acesso/10/cancelar');
    expect(fixture.nativeElement.textContent).toContain(
      'O motivo não pode conter apenas espaços em branco.',
    );

    motivoInput.value = 'Aula transferida para outro bloco.';
    motivoInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    const postReq = httpMock.expectOne('/api/v1/solicitacoes-acesso/10/cancelar');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      motivoCancelamento: 'Aula transferida para outro bloco.',
    });

    const cancelada = makeSolicitacao({
      id: 10,
      statusChamado: 'CANCELADO',
      motivoDecisao: 'Aula transferida para outro bloco.',
    });
    postReq.flush(cancelada);

    httpMock.expectOne('/api/v1/solicitacoes-acesso?page=0&size=15').flush({
      content: [cancelada, concluida],
      page: 0,
      size: 15,
      totalElements: 2,
      totalPages: 1,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const pageText = fixture.nativeElement.textContent as string;
    expect(pageText).toContain('Indeferida / Cancelada');
    expect(pageText).toContain('Aula transferida para outro bloco.');
  });

  it('deve exibir solicitante e permitir aprovação e indeferimento para ADMINISTRADOR', async () => {
    perfilSignal.set('ADMINISTRADOR');

    const pendente = makeSolicitacao({
      id: 21,
      protocolo: 'CHM-20261208-021',
      statusChamado: 'ABERTO',
    });
    const emAnalise = makeSolicitacao({
      id: 22,
      protocolo: 'CHM-20261208-022',
      statusChamado: 'EM_ATENDIMENTO',
      solicitanteNome: 'Prof. Carlos Souza',
      solicitanteMatricula: '7654321',
      solicitanteEmail: 'carlos.souza@ifce.edu.br',
    });

    const fixture = TestBed.createComponent(SolicitacoesAcessoListPage);
    fixture.detectChanges();
    flushInitialLoads([pendente, emAnalise]);
    fixture.detectChanges();
    await fixture.whenStable();

    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('+ Nova Solicitação');
    expect(text).toContain('Prof. Ana Lima');
    expect(text).toContain('SIAPE 1234567');
    expect(text).toContain('ana.lima@ifce.edu.br');
    expect(text).toContain('Em análise');

    const aprovarBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b) =>
      (b as HTMLButtonElement).textContent?.includes('Aprovar Acesso'),
    ) as HTMLButtonElement[];
    expect(aprovarBtns.length).toBe(2);

    aprovarBtns[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    const confirmarAprovacaoBtn = Array.from(
      fixture.nativeElement.querySelectorAll('[role="dialog"] button'),
    ).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Aprovar Acesso'),
    ) as HTMLButtonElement;
    confirmarAprovacaoBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const aprovarReq = httpMock.expectOne('/api/v1/solicitacoes-acesso/21/aprovar');
    expect(aprovarReq.request.method).toBe('POST');
    expect(aprovarReq.request.body).toBeNull();
    const aprovada = makeSolicitacao({ id: 21, statusChamado: 'CONCLUIDO' });
    aprovarReq.flush(aprovada);

    httpMock.expectOne('/api/v1/solicitacoes-acesso?page=0&size=15').flush({
      content: [emAnalise, aprovada],
      page: 0,
      size: 15,
      totalElements: 2,
      totalPages: 1,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Aprovada');

    const indeferirBtns = Array.from(fixture.nativeElement.querySelectorAll('button')).filter((b) =>
      (b as HTMLButtonElement).textContent?.includes('Indeferir'),
    ) as HTMLButtonElement[];
    expect(indeferirBtns.length).toBe(1);
    indeferirBtns[0].click();
    fixture.detectChanges();
    await fixture.whenStable();

    const motivoInput = fixture.nativeElement.querySelector(
      '#decisao-motivo',
    ) as HTMLTextAreaElement;
    motivoInput.value = 'Conflito de horário com manutenção programada.';
    motivoInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    const indeferirReq = httpMock.expectOne('/api/v1/solicitacoes-acesso/22/indeferir');
    expect(indeferirReq.request.method).toBe('POST');
    expect(indeferirReq.request.body).toEqual({
      motivo: 'Conflito de horário com manutenção programada.',
    });
    const indeferida = makeSolicitacao({
      id: 22,
      statusChamado: 'CANCELADO',
      motivoDecisao: 'Conflito de horário com manutenção programada.',
    });
    indeferirReq.flush(indeferida);

    httpMock.expectOne('/api/v1/solicitacoes-acesso?page=0&size=15').flush({
      content: [aprovada, indeferida],
      page: 0,
      size: 15,
      totalElements: 2,
      totalPages: 1,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain(
      'Conflito de horário com manutenção programada.',
    );
  });

  it('deve aplicar filtros de busca, status e laboratório nas consultas GET', async () => {
    const fixture = TestBed.createComponent(SolicitacoesAcessoListPage);
    fixture.detectChanges();
    flushInitialLoads([]);
    fixture.detectChanges();
    await fixture.whenStable();

    const buscaInput = fixture.nativeElement.querySelector('#sol-filtro-busca') as HTMLInputElement;
    buscaInput.value = 'Redes';
    buscaInput.dispatchEvent(new Event('input'));

    httpMock.expectOne('/api/v1/solicitacoes-acesso?page=0&size=15&busca=Redes').flush({
      content: [],
      page: 0,
      size: 15,
      totalElements: 0,
      totalPages: 0,
    });

    const statusSelect = fixture.nativeElement.querySelector(
      '#sol-filtro-status',
    ) as HTMLSelectElement;
    statusSelect.value = 'ABERTO';
    statusSelect.dispatchEvent(new Event('change'));

    httpMock
      .expectOne('/api/v1/solicitacoes-acesso?page=0&size=15&status=ABERTO&busca=Redes')
      .flush({
        content: [],
        page: 0,
        size: 15,
        totalElements: 0,
        totalPages: 0,
      });

    const labSelect = fixture.nativeElement.querySelector('#sol-filtro-lab') as HTMLSelectElement;
    labSelect.value = '1';
    labSelect.dispatchEvent(new Event('change'));

    httpMock
      .expectOne(
        '/api/v1/solicitacoes-acesso?page=0&size=15&status=ABERTO&laboratorioId=1&busca=Redes',
      )
      .flush({
        content: [],
        page: 0,
        size: 15,
        totalElements: 0,
        totalPages: 0,
      });
  });
});
