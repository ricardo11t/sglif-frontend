import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PerfilAcesso } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { MovimentacaoModalComponent } from '../components/movimentacao-modal.component';
import { InventarioListPage } from './inventario-list.page';

describe('InventarioListPage', () => {
  let httpMock: HttpTestingController;
  const perfilSignal = signal<PerfilAcesso | null>('ADMINISTRADOR');

  beforeEach(async () => {
    perfilSignal.set('ADMINISTRADOR');

    await TestBed.configureTestingModule({
      imports: [InventarioListPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            perfil: perfilSignal.asReadonly(),
          },
        },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function flushInitialLoads(equipamentos: unknown[] = [], movimentacoes: unknown[] = []): void {
    httpMock.expectOne('/api/v1/laboratorios?page=0&size=200').flush({
      content: [
        {
          id: 1,
          nomeIdentificacao: 'Lab Redes',
          bloco: 'Bloco A',
          sala: '101',
          statusLaboratorio: 'ATIVO',
        },
        {
          id: 2,
          nomeIdentificacao: 'Lab Reforma',
          bloco: 'Bloco B',
          sala: '202',
          statusLaboratorio: 'INATIVO',
        },
      ],
      page: 0,
      size: 200,
      totalElements: 2,
      totalPages: 1,
    });

    httpMock
      .expectOne('/api/v1/equipamentos?page=0&size=15&incluirInativos=false')
      .flush({
        content: equipamentos,
        page: 0,
        size: 15,
        totalElements: equipamentos.length,
        totalPages: equipamentos.length > 0 ? 1 : 0,
      });

    httpMock
      .expectOne('/api/v1/movimentacoes?page=0&size=15&statusChamado=ABERTO')
      .flush({
        content: movimentacoes,
        page: 0,
        size: 15,
        totalElements: movimentacoes.length,
        totalPages: movimentacoes.length > 0 ? 1 : 0,
      });
  }

  it('deve aplicar RBAC para DOCENTE e bloquear movimentação de ativo EM_MANUTENCAO (UC06-E2)', async () => {
    perfilSignal.set('DOCENTE');
    const fixture = TestBed.createComponent(InventarioListPage);
    await fixture.whenStable();

    flushInitialLoads([
      {
        id: 10,
        idLaboratorio: 1,
        laboratorioNome: 'Lab Redes',
        laboratorioBloco: 'Bloco A',
        laboratorioSala: '101',
        numeroPatrimonio: 'PAT-010',
        tagInterna: null,
        categoria: 'Desktop',
        fabricanteModelo: 'Dell 7010',
        statusOperacional: 'OPERACIONAL',
        possuiOrdemServicoAberta: false,
        idChamadoMovimentacaoAtiva: null,
        protocoloMovimentacaoAtiva: null,
        dataCadastro: '2026-12-08T10:00:00Z',
        atualizadoEm: '2026-12-08T10:00:00Z',
        excluidoEm: null,
      },
      {
        id: 11,
        idLaboratorio: 1,
        laboratorioNome: 'Lab Redes',
        laboratorioBloco: 'Bloco A',
        laboratorioSala: '101',
        numeroPatrimonio: null,
        tagInterna: 'SGLIF-TAG-000011',
        categoria: 'Projetor',
        fabricanteModelo: 'Epson',
        statusOperacional: 'EM_MANUTENCAO',
        possuiOrdemServicoAberta: true,
        idChamadoMovimentacaoAtiva: null,
        protocoloMovimentacaoAtiva: null,
        dataCadastro: '2026-12-08T10:00:00Z',
        atualizadoEm: '2026-12-08T10:00:00Z',
        excluidoEm: null,
      },
    ]);

    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';
    expect(text).toContain('PAT-010');
    expect(text).toContain('SGLIF-TAG-000011');
    expect(text).not.toContain('+ Novo Equipamento');
    expect(text).not.toContain('Inativar');
    expect(text).not.toContain('Editar');

    const moveButtons = Array.from(el.querySelectorAll('button')).filter(
      (btn) => btn.textContent?.trim() === 'Movimentar',
    );
    expect(moveButtons).toHaveLength(2);
    expect(moveButtons[0].disabled).toBe(false);
    expect(moveButtons[1].disabled).toBe(true);
    expect(moveButtons[1].title).toContain(
      'Este item não pode ser movido pois encontra-se sob manutenção técnica',
    );
  });

  it('deve exibir erro 422 literal UC06-E1 no modal quando destino for INATIVO', async () => {
    const fixture = TestBed.createComponent(InventarioListPage);
    await fixture.whenStable();

    flushInitialLoads([
      {
        id: 10,
        idLaboratorio: 1,
        laboratorioNome: 'Lab Redes',
        laboratorioBloco: 'Bloco A',
        laboratorioSala: '101',
        numeroPatrimonio: 'PAT-010',
        tagInterna: null,
        categoria: 'Desktop',
        fabricanteModelo: 'Dell',
        statusOperacional: 'OPERACIONAL',
        possuiOrdemServicoAberta: false,
        idChamadoMovimentacaoAtiva: null,
        protocoloMovimentacaoAtiva: null,
        dataCadastro: '2026-12-08T10:00:00Z',
        atualizadoEm: '2026-12-08T10:00:00Z',
        excluidoEm: null,
      },
    ]);
    await fixture.whenStable();

    const moveBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Movimentar');
    moveBtn?.click();
    await fixture.whenStable();

    const modal = fixture.debugElement.query(By.directive(MovimentacaoModalComponent));
    modal.triggerEventHandler('confirm', {
      idEquipamento: 10,
      idLaboratorioDestino: 2,
      justificativa: 'Mover para sala 202',
    });
    await fixture.whenStable();

    const postMov = httpMock.expectOne('/api/v1/movimentacoes');
    postMov.flush(
      {
        status: 422,
        title: 'Regra de negócio violada',
        detail:
          'Operação cancelada: O laboratório de destino está inativo para manutenção ou reformas',
        code: 'LABORATORIO_DESTINO_INATIVO',
      },
      { status: 422, statusText: 'Unprocessable Content' },
    );

    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Operação cancelada: O laboratório de destino está inativo para manutenção ou reformas',
    );
  });

  it('deve confirmar recebimento de movimentação pendente na aba Movimentações', async () => {
    const fixture = TestBed.createComponent(InventarioListPage);
    await fixture.whenStable();

    const pendente = {
      idChamado: 55,
      protocolo: 'CHM-20261208-001',
      statusChamado: 'ABERTO',
      idEquipamento: 10,
      numeroPatrimonio: 'PAT-010',
      tagInterna: null,
      categoriaEquipamento: 'Desktop',
      idLabOrigem: 1,
      labOrigemNome: 'Lab Redes',
      labOrigemBloco: 'Bloco A',
      labOrigemSala: '101',
      idLabDestino: 3,
      labDestinoNome: 'Lab Software',
      labDestinoBloco: 'Bloco C',
      labDestinoSala: '301',
      idSolicitante: 1,
      solicitanteNome: 'Admin',
      justificativa: 'Remanejamento semestral',
      motivoCancelamento: null,
      dataAbertura: '2026-12-08T10:00:00Z',
      dataFechamento: null,
      atualizadoEm: '2026-12-08T10:00:00Z',
    };

    flushInitialLoads([], [pendente]);
    await fixture.whenStable();

    const movTabBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Movimentações'));
    movTabBtn?.click();
    await fixture.whenStable();

    httpMock
      .expectOne('/api/v1/movimentacoes?page=0&size=15&statusChamado=ABERTO')
      .flush({
        content: [pendente],
        page: 0,
        size: 15,
        totalElements: 1,
        totalPages: 1,
      });
    await fixture.whenStable();

    const confirmBtn = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Confirmar Recebimento'));
    confirmBtn?.click();
    await fixture.whenStable();

    const confirmReq = httpMock.expectOne('/api/v1/movimentacoes/55/confirmar-recebimento');
    expect(confirmReq.request.method).toBe('POST');
    confirmReq.flush({ ...pendente, statusChamado: 'CONCLUIDO' });
    await fixture.whenStable();

    httpMock
      .expectOne('/api/v1/movimentacoes?page=0&size=15&statusChamado=ABERTO')
      .flush({ content: [], page: 0, size: 15, totalElements: 0, totalPages: 0 });
    httpMock
      .expectOne('/api/v1/equipamentos?page=0&size=15&incluirInativos=false')
      .flush({ content: [], page: 0, size: 15, totalElements: 0, totalPages: 0 });
  });
});
