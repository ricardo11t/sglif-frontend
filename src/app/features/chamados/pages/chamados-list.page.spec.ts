import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { PerfilAcesso } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { NovoChamadoModalComponent } from '../components/novo-chamado-modal.component';
import { ChamadosListPage } from './chamados-list.page';

describe('ChamadosListPage', () => {
  let httpMock: HttpTestingController;
  const perfilSignal = signal<PerfilAcesso | null>('ALUNO');

  beforeEach(async () => {
    perfilSignal.set('ALUNO');

    await TestBed.configureTestingModule({
      imports: [ChamadosListPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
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

  function flushInitialLoads(chamados: unknown[] = []): void {
    httpMock.expectOne('/api/v1/laboratorios?status=ATIVO&page=0&size=200').flush({
      content: [
        {
          id: 1,
          nomeIdentificacao: 'Lab Redes 01',
          bloco: 'Bloco B',
          sala: '201',
          statusLaboratorio: 'ATIVO',
        },
      ],
      page: 0,
      size: 200,
      totalElements: 1,
      totalPages: 1,
    });

    httpMock.expectOne('/api/v1/usuarios/docentes-ativos').flush([
      {
        id: 22,
        nomeCompleto: 'Prof. Carlos Mendes',
        matriculaSiape: '998877',
        emailInstitucional: 'carlos.mendes@ifce.edu.br',
      },
    ]);

    httpMock.expectOne('/api/v1/chamados?page=0&size=15').flush({
      content: chamados,
      page: 0,
      size: 15,
      totalElements: chamados.length,
      totalPages: chamados.length > 0 ? 1 : 0,
    });
  }

  it('deve renderizar a listagem de chamados para aluno com docente presente', () => {
    const fixture = TestBed.createComponent(ChamadosListPage);
    fixture.detectChanges();

    flushInitialLoads([
      {
        id: 5,
        protocolo: 'CHM-20261208-001',
        tipoChamado: 'MANUTENCAO',
        categoriaProblema: 'HARDWARE',
        prioridade: 'ALTA',
        statusChamado: 'EM_ATENDIMENTO',
        idLabOrigem: 1,
        labOrigemNome: 'Lab Redes 01',
        labOrigemBloco: 'Bloco B',
        labOrigemSala: '201',
        idEquipamento: 7,
        equipamentoPatrimonio: 'PAT-100',
        equipamentoTagInterna: null,
        equipamentoCategoria: 'Desktop',
        idSolicitante: 30,
        solicitanteNome: 'Maria Aluna',
        solicitantePerfil: 'ALUNO',
        idDocentePresente: 22,
        docentePresenteNome: 'Prof. Carlos Mendes',
        idTecnicoAtribuido: 10,
        tecnicoAtribuidoNome: 'Técnico Paulo',
        idOrdemServico: null,
        statusOrdemServico: null,
        dataAbertura: '2026-12-08T10:00:00Z',
        dataTriagem: '2026-12-08T10:15:00Z',
        dataFechamento: null,
        atualizadoEm: '2026-12-08T10:15:00Z',
      },
    ]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('CHM-20261208-001');
    expect(text).toContain('Prof. Carlos Mendes');
    expect(text).toContain('PAT-100');
  });

  it('deve exibir alerta UC11-E2 no modal e propagar erro 422 UC11-E1 ao abrir sem docente', async () => {
    const fixture = TestBed.createComponent(ChamadosListPage);
    fixture.detectChanges();
    flushInitialLoads([]);
    fixture.detectChanges();

    const btnAbrir = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Abrir Chamado'),
    ) as HTMLButtonElement;
    btnAbrir.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const modal = fixture.debugElement.query(By.directive(NovoChamadoModalComponent))
      .componentInstance as NovoChamadoModalComponent;

    const labSelect = fixture.nativeElement.querySelector('#chm-lab') as HTMLSelectElement;
    labSelect.value = '1';
    labSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    httpMock.expectOne('/api/v1/chamados/laboratorios/1/equipamentos-opcoes').flush([
      {
        idEquipamento: 9,
        numeroPatrimonio: 'PAT-OCUPADO',
        tagInterna: null,
        categoria: 'Projetor',
        fabricanteModelo: 'Epson',
        statusOperacional: 'OPERACIONAL',
        disponivelParaChamado: false,
        protocoloChamadoAtivo: 'CHM-20261208-001',
      },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    const eqSelect = fixture.nativeElement.querySelector('#chm-eq') as HTMLSelectElement;
    eqSelect.value = '9';
    eqSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('UC11-E2');
    expect(fixture.nativeElement.textContent).toContain('CHM-20261208-001');

    modal.submitForm.emit({
      idLabOrigem: 1,
      idEquipamento: null,
      idDocentePresente: null,
      categoriaProblema: 'HARDWARE',
      descricaoJustificativa: 'Monitor sem sinal.',
    });

    const postReq = httpMock.expectOne('/api/v1/chamados');
    expect(postReq.request.method).toBe('POST');
    postReq.flush(
      {
        title: 'Regra de negócio',
        status: 422,
        detail: 'Por favor, selecione o docente presente durante a aula para prosseguir',
        code: 'DOCENTE_PRESENTE_OBRIGATORIO',
      },
      { status: 422, statusText: 'Unprocessable Content' },
    );
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain(
      'Por favor, selecione o docente presente durante a aula para prosseguir',
    );
  });
});
