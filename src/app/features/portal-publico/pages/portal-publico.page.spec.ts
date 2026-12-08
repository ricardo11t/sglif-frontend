import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { LaboratorioPublicoDetalheModalComponent } from '../components/laboratorio-publico-detalhe-modal.component';
import { LaboratorioPublicoDetalhe, LaboratorioPublicoResumo } from '../portal-publico.models';
import { PortalPublicoPage } from './portal-publico.page';

function buildLab(overrides: Partial<LaboratorioPublicoResumo> = {}): LaboratorioPublicoResumo {
  return {
    id: 1,
    nomeIdentificacao: 'Lab de Redes',
    bloco: 'Bloco A',
    sala: '104',
    curso: 'Telemática',
    capacidadeAlunos: 30,
    statusCadastro: 'ATIVO',
    estadoOperacional: 'OPERACIONAL',
    previsaoRetorno: null,
    mensagemIndisponibilidade: null,
    equipamentosTotais: 20,
    equipamentosOperacionais: 18,
    equipamentosComDefeito: 1,
    equipamentosEmManutencao: 1,
    chamadosManutencaoAbertos: 0,
    ...overrides,
  };
}

describe('PortalPublicoPage', () => {
  let httpMock: HttpTestingController;
  const isAuthenticatedSignal = signal(false);

  beforeEach(async () => {
    isAuthenticatedSignal.set(false);

    await TestBed.configureTestingModule({
      imports: [PortalPublicoPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: isAuthenticatedSignal.asReadonly(),
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function flushInitialLoad(
    labs: LaboratorioPublicoResumo[],
    options: {
      blocos?: string[];
      cursos?: string[];
      page?: number;
      size?: number;
      totalElements?: number;
      totalPages?: number;
    } = {},
  ): void {
    const filtrosReq = httpMock.expectOne('/api/v1/public/laboratorios/filtros');
    expect(filtrosReq.request.method).toBe('GET');
    filtrosReq.flush({
      blocos: options.blocos ?? ['Bloco A', 'Bloco B'],
      cursos: options.cursos ?? ['Telemática', 'Computação'],
    });

    const listReq = httpMock.expectOne(
      (req) =>
        req.url === '/api/v1/public/laboratorios' &&
        req.params.get('page') === String(options.page ?? 0) &&
        req.params.get('size') === String(options.size ?? 50),
    );
    expect(listReq.request.method).toBe('GET');
    listReq.flush({
      content: labs,
      page: options.page ?? 0,
      size: options.size ?? 50,
      totalElements: options.totalElements ?? labs.length,
      totalPages: options.totalPages ?? (labs.length > 0 ? 1 : 0),
    });
  }

  it('deve carregar o portal anonimamente, preencher filtros e exibir disponibilidade operacional', async () => {
    const fixture = TestBed.createComponent(PortalPublicoPage);
    await fixture.whenStable();

    flushInitialLoad([
      buildLab({
        id: 1,
        nomeIdentificacao: 'Lab de Redes Avançadas',
        bloco: 'Bloco A',
        sala: '104',
        curso: 'Telemática',
        capacidadeAlunos: 30,
        equipamentosOperacionais: 18,
        equipamentosTotais: 20,
      }),
    ]);

    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Portal de Disponibilidade de Laboratórios');
    expect(text).toContain('Lab de Redes Avançadas');
    expect(text).toContain('Sala 104 • Telemática');
    expect(text).toContain('Capacidade: 30 lugares');
    expect(text).toContain('18 / 20');
    expect(text).toContain('90%');

    const blocoOptions = Array.from(host.querySelectorAll('#pub-bloco option')).map((opt) =>
      opt.textContent?.trim(),
    );
    expect(blocoOptions).toEqual(['Todos os blocos', 'Bloco A', 'Bloco B']);

    const cursoOptions = Array.from(host.querySelectorAll('#pub-curso option')).map((opt) =>
      opt.textContent?.trim(),
    );
    expect(cursoOptions).toEqual(['Todos os cursos', 'Telemática', 'Computação']);
  });

  it('deve agrupar os laboratórios por bloco preservando a ordem do backend', async () => {
    const fixture = TestBed.createComponent(PortalPublicoPage);
    await fixture.whenStable();

    flushInitialLoad([
      buildLab({ id: 1, bloco: 'Bloco A', sala: '101', nomeIdentificacao: 'Lab A1' }),
      buildLab({ id: 2, bloco: 'Bloco A', sala: '102', nomeIdentificacao: 'Lab A2' }),
      buildLab({ id: 3, bloco: 'Bloco B', sala: '201', nomeIdentificacao: 'Lab B1' }),
    ]);

    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const headings = Array.from(host.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(headings).toEqual(['Bloco A', 'Bloco B']);

    const blocoASection = host.querySelector('section[aria-label="Laboratórios do Bloco A"]');
    const blocoBSection = host.querySelector('section[aria-label="Laboratórios do Bloco B"]');

    expect(blocoASection?.textContent).toContain('Lab A1');
    expect(blocoASection?.textContent).toContain('Lab A2');
    expect(blocoASection?.textContent).not.toContain('Lab B1');
    expect(blocoASection?.textContent).toContain('2 laboratórios');

    expect(blocoBSection?.textContent).toContain('Lab B1');
    expect(blocoBSection?.textContent).toContain('1 laboratório');
  });

  it('deve aplicar filtros por bloco, curso, estadoOperacional e busca e limpar filtros corretamente', async () => {
    const fixture = TestBed.createComponent(PortalPublicoPage);
    await fixture.whenStable();

    flushInitialLoad([buildLab()]);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;

    const blocoSelect = host.querySelector('#pub-bloco') as HTMLSelectElement;
    blocoSelect.value = 'Bloco A';
    blocoSelect.dispatchEvent(new Event('change'));
    httpMock
      .expectOne(
        (req) =>
          req.url === '/api/v1/public/laboratorios' &&
          req.params.get('bloco') === 'Bloco A' &&
          req.params.get('page') === '0',
      )
      .flush({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 });

    const cursoSelect = host.querySelector('#pub-curso') as HTMLSelectElement;
    cursoSelect.value = 'Telemática';
    cursoSelect.dispatchEvent(new Event('change'));
    httpMock
      .expectOne(
        (req) =>
          req.url === '/api/v1/public/laboratorios' &&
          req.params.get('bloco') === 'Bloco A' &&
          req.params.get('curso') === 'Telemática',
      )
      .flush({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 });

    const estadoSelect = host.querySelector('#pub-estado') as HTMLSelectElement;
    estadoSelect.value = 'MANUTENCAO_PARCIAL';
    estadoSelect.dispatchEvent(new Event('change'));
    httpMock
      .expectOne(
        (req) =>
          req.url === '/api/v1/public/laboratorios' &&
          req.params.get('bloco') === 'Bloco A' &&
          req.params.get('curso') === 'Telemática' &&
          req.params.get('estadoOperacional') === 'MANUTENCAO_PARCIAL',
      )
      .flush({ content: [], page: 0, size: 50, totalElements: 0, totalPages: 0 });

    const buscaInput = host.querySelector('#pub-busca') as HTMLInputElement;
    buscaInput.value = 'Redes';
    buscaInput.dispatchEvent(new Event('input'));

    const form = host.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));

    const filteredReq = httpMock.expectOne(
      (req) =>
        req.url === '/api/v1/public/laboratorios' &&
        req.params.get('bloco') === 'Bloco A' &&
        req.params.get('curso') === 'Telemática' &&
        req.params.get('estadoOperacional') === 'MANUTENCAO_PARCIAL' &&
        req.params.get('busca') === 'Redes' &&
        req.params.get('page') === '0',
    );
    filteredReq.flush({
      content: [buildLab({ estadoOperacional: 'MANUTENCAO_PARCIAL' })],
      page: 0,
      size: 50,
      totalElements: 1,
      totalPages: 1,
    });
    await fixture.whenStable();

    const clearBtn = Array.from(host.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Limpar filtros'),
    );
    clearBtn?.click();

    const resetReq = httpMock.expectOne(
      (req) =>
        req.url === '/api/v1/public/laboratorios' &&
        !req.params.has('bloco') &&
        !req.params.has('curso') &&
        !req.params.has('estadoOperacional') &&
        !req.params.has('busca') &&
        req.params.get('page') === '0',
    );
    resetReq.flush({
      content: [buildLab()],
      page: 0,
      size: 50,
      totalElements: 1,
      totalPages: 1,
    });

    await fixture.whenStable();
    expect(buscaInput.value).toBe('');
    expect(blocoSelect.value).toBe('');
    expect(cursoSelect.value).toBe('');
    expect(estadoSelect.value).toBe('');
  });

  it('deve renderizar estados operacionais, proteção contra divisão por zero e aviso literal de interdição', async () => {
    const fixture = TestBed.createComponent(PortalPublicoPage);
    await fixture.whenStable();

    const mensagemInterditado =
      'Este laboratório encontra-se temporariamente fechado para reformas/manutenção geral. Previsão de retorno: 15/03/2027';

    flushInitialLoad([
      buildLab({
        id: 1,
        nomeIdentificacao: 'Lab 1',
        estadoOperacional: 'OPERACIONAL',
        equipamentosTotais: 10,
        equipamentosOperacionais: 10,
      }),
      buildLab({
        id: 2,
        nomeIdentificacao: 'Lab 2',
        estadoOperacional: 'MANUTENCAO_PARCIAL',
        equipamentosTotais: 0,
        equipamentosOperacionais: 0,
        equipamentosComDefeito: 0,
        equipamentosEmManutencao: 0,
        chamadosManutencaoAbertos: 1,
      }),
      buildLab({
        id: 3,
        nomeIdentificacao: 'Lab 3',
        statusCadastro: 'INATIVO',
        estadoOperacional: 'INTERDITADO',
        previsaoRetorno: '2027-03-15',
        mensagemIndisponibilidade: mensagemInterditado,
        equipamentosTotais: 10,
        equipamentosOperacionais: 0,
      }),
    ]);

    await fixture.whenStable();

    const badges = fixture.debugElement
      .queryAll(By.directive(StatusBadgeComponent))
      .map((de) => (de.componentInstance as StatusBadgeComponent).status());
    expect(badges).toEqual(['OPERACIONAL', 'MANUTENCAO_PARCIAL', 'INTERDITADO']);

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('0 / 0');
    expect(text).toContain('(0%)');
    expect(text).not.toContain('NaN');

    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain(mensagemInterditado);
  });

  it('deve abrir o modal com detalhamento de equipamentos por categoria, tratar erro 404 e fechar via botão ou Escape', async () => {
    const fixture = TestBed.createComponent(PortalPublicoPage);
    await fixture.whenStable();

    flushInitialLoad([
      buildLab({
        id: 10,
        nomeIdentificacao: 'Lab de Telemática',
        equipamentosTotais: 25,
        equipamentosOperacionais: 22,
        equipamentosComDefeito: 2,
        equipamentosEmManutencao: 1,
        chamadosManutencaoAbertos: 2,
      }),
    ]);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const verBtn = Array.from(host.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Ver equipamentos'),
    );
    verBtn?.click();
    await fixture.whenStable();

    const detailReq = httpMock.expectOne('/api/v1/public/laboratorios/10');
    expect(detailReq.request.method).toBe('GET');

    const detalhe: LaboratorioPublicoDetalhe = {
      ...buildLab({
        id: 10,
        nomeIdentificacao: 'Lab de Telemática',
        equipamentosTotais: 25,
        equipamentosOperacionais: 22,
        equipamentosComDefeito: 2,
        equipamentosEmManutencao: 1,
        chamadosManutencaoAbertos: 2,
      }),
      categoriasEquipamentos: [
        {
          categoria: 'Desktop',
          quantidadeTotal: 20,
          quantidadeOperacional: 18,
          quantidadeComDefeito: 1,
          quantidadeEmManutencao: 1,
        },
        {
          categoria: 'Projetor',
          quantidadeTotal: 5,
          quantidadeOperacional: 4,
          quantidadeComDefeito: 1,
          quantidadeEmManutencao: 0,
        },
      ],
    };
    detailReq.flush(detalhe);
    await fixture.whenStable();

    const dialog = host.querySelector('[role="dialog"][aria-modal="true"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('Desktop');
    expect(dialog?.textContent).toContain('Projetor');
    expect(dialog?.textContent).toContain('22 / 25 operacionais (88%)');

    const closeBtn = host.querySelector('button[aria-label="Fechar janela"]') as HTMLButtonElement;
    closeBtn.click();
    await fixture.whenStable();
    expect(host.querySelector('[role="dialog"]')).toBeNull();

    // Testa erro 404 na busca detalhada e fechamento por Escape
    verBtn?.click();
    await fixture.whenStable();

    const failedDetailReq = httpMock.expectOne('/api/v1/public/laboratorios/10');
    failedDetailReq.flush(
      {
        status: 404,
        title: 'Recurso não encontrado',
        detail: 'Laboratório não encontrado.',
        code: 'LABORATORIO_NOT_FOUND',
      },
      { status: 404, statusText: 'Not Found' },
    );
    await fixture.whenStable();

    const modalAlert = host.querySelector('[role="dialog"] [role="alert"]');
    expect(modalAlert?.textContent).toContain('Laboratório não encontrado.');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
  });

  it('deve ignorar resposta obsoleta ao trocar rapidamente de laboratório no modal', async () => {
    const fixture = TestBed.createComponent(PortalPublicoPage);
    await fixture.whenStable();

    flushInitialLoad([
      buildLab({ id: 10, nomeIdentificacao: 'Lab 10' }),
      buildLab({ id: 20, nomeIdentificacao: 'Lab 20' }),
    ]);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const detailButtons = Array.from(host.querySelectorAll('button')).filter((btn) =>
      btn.textContent?.includes('Ver equipamentos'),
    );

    detailButtons[0].click();
    detailButtons[1].click();
    await fixture.whenStable();

    const req10 = httpMock.expectOne('/api/v1/public/laboratorios/10');
    const req20 = httpMock.expectOne('/api/v1/public/laboratorios/20');

    req20.flush({
      ...buildLab({ id: 20, nomeIdentificacao: 'Lab 20' }),
      categoriasEquipamentos: [],
    });
    req10.flush({
      ...buildLab({ id: 10, nomeIdentificacao: 'Lab 10' }),
      categoriasEquipamentos: [],
    });
    await fixture.whenStable();

    const modalTitle = host.querySelector('#lab-publico-detalhe-title')?.textContent?.trim();
    expect(modalTitle).toBe('Lab 20');
  });

  it('deve alternar o CTA contextual do cabeçalho entre /login (anônimo) e /inicio (autenticado)', async () => {
    isAuthenticatedSignal.set(false);
    const anonFixture = TestBed.createComponent(PortalPublicoPage);
    await anonFixture.whenStable();
    flushInitialLoad([]);
    await anonFixture.whenStable();

    const anonHost = anonFixture.nativeElement as HTMLElement;
    expect(anonHost.querySelector('a[href="/login"]')?.textContent).toContain('Entrar no SGLIF');
    expect(anonHost.querySelector('a[href="/inicio"]')).toBeNull();
    anonFixture.destroy();

    isAuthenticatedSignal.set(true);
    const authFixture = TestBed.createComponent(PortalPublicoPage);
    await authFixture.whenStable();
    flushInitialLoad([]);
    await authFixture.whenStable();

    const authHost = authFixture.nativeElement as HTMLElement;
    expect(authHost.querySelector('a[href="/inicio"]')?.textContent).toContain('Ir para o Sistema');
    expect(authHost.querySelector('a[href="/login"]')).toBeNull();
  });

  it('não deve expor PII nem códigos internos de especificação na interface visível', async () => {
    const fixture = TestBed.createComponent(PortalPublicoPage);
    await fixture.whenStable();

    flushInitialLoad([
      buildLab({
        id: 5,
        estadoOperacional: 'INTERDITADO',
        mensagemIndisponibilidade:
          'Este laboratório encontra-se temporariamente fechado para reformas/manutenção geral. Previsão de retorno: A definir',
      }),
    ]);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const verBtn = Array.from(host.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes('Ver equipamentos'),
    );
    verBtn?.click();
    await fixture.whenStable();

    httpMock.expectOne('/api/v1/public/laboratorios/5').flush({
      ...buildLab({
        id: 5,
        estadoOperacional: 'INTERDITADO',
        mensagemIndisponibilidade:
          'Este laboratório encontra-se temporariamente fechado para reformas/manutenção geral. Previsão de retorno: A definir',
      }),
      categoriasEquipamentos: [
        {
          categoria: 'Switch',
          quantidadeTotal: 4,
          quantidadeOperacional: 0,
          quantidadeComDefeito: 2,
          quantidadeEmManutencao: 2,
        },
      ],
    });
    await fixture.whenStable();

    const modalComponent = fixture.debugElement.query(
      By.directive(LaboratorioPublicoDetalheModalComponent),
    );
    expect(modalComponent).not.toBeNull();

    const fullText = host.textContent ?? '';
    for (const forbidden of [
      'matriculaSiape',
      'emailInstitucional',
      '@ifce.edu.br',
      'Solicitante',
      'Docente Responsável',
      'Técnico Atribuído',
      'UC09',
      'RF-19',
      'DE-05',
    ]) {
      expect(fullText).not.toContain(forbidden);
    }
  });

  it('deve renderizar estado vazio, erro de carregamento e paginação quando totalPages > 1', async () => {
    const emptyFixture = TestBed.createComponent(PortalPublicoPage);
    await emptyFixture.whenStable();
    flushInitialLoad([]);
    await emptyFixture.whenStable();

    const emptyHost = emptyFixture.nativeElement as HTMLElement;
    expect(emptyHost.querySelector('[role="status"]')?.textContent).toContain(
      'Nenhum laboratório cadastrado no portal no momento.',
    );
    emptyFixture.destroy();

    const errorFixture = TestBed.createComponent(PortalPublicoPage);
    await errorFixture.whenStable();
    httpMock.expectOne('/api/v1/public/laboratorios/filtros').flush({ blocos: [], cursos: [] });
    httpMock
      .expectOne((req) => req.url === '/api/v1/public/laboratorios')
      .flush(
        {
          status: 500,
          title: 'Erro interno',
          detail: 'Falha ao consultar disponibilidade pública.',
        },
        { status: 500, statusText: 'Internal Server Error' },
      );
    await errorFixture.whenStable();

    const errorHost = errorFixture.nativeElement as HTMLElement;
    expect(errorHost.querySelector('[role="alert"]')?.textContent).toContain(
      'Falha ao consultar disponibilidade pública.',
    );
    errorFixture.destroy();

    const pagedFixture = TestBed.createComponent(PortalPublicoPage);
    await pagedFixture.whenStable();
    flushInitialLoad([buildLab({ id: 1 })], {
      page: 0,
      size: 50,
      totalElements: 75,
      totalPages: 2,
    });
    await pagedFixture.whenStable();

    expect(pagedFixture.debugElement.query(By.directive(PaginationComponent))).not.toBeNull();
  });
});
