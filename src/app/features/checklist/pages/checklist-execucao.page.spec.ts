import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ChecklistExecucaoPage } from './checklist-execucao.page';

describe('ChecklistExecucaoPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChecklistExecucaoPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve carregar itens do laboratório, submeter checklist e abrir chamados no diálogo UC05-E1', async () => {
    const fixture = TestBed.createComponent(ChecklistExecucaoPage);
    await fixture.whenStable();

    httpMock
      .expectOne('/api/v1/laboratorios?status=ATIVO&page=0&size=200')
      .flush({
        content: [
          {
            id: 1,
            nomeIdentificacao: 'Lab Informática 1',
            bloco: 'Bloco A',
            sala: '101',
            statusLaboratorio: 'ATIVO',
          },
        ],
        page: 0,
        size: 200,
        totalElements: 1,
        totalPages: 1,
      });
    await fixture.whenStable();

    const selectEl = (fixture.nativeElement as HTMLElement).querySelector(
      '#chk-lab-select',
    ) as HTMLSelectElement;
    selectEl.value = '1';
    selectEl.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    httpMock.expectOne('/api/v1/checklists/laboratorios/1/itens-afericao').flush([
      {
        idEquipamento: 20,
        numeroPatrimonio: 'PAT-20',
        tagInterna: null,
        categoria: 'Monitor',
        fabricanteModelo: 'LG 24',
        statusOperacional: 'OPERACIONAL',
        avaliavel: true,
        motivoBloqueio: null,
      },
      {
        idEquipamento: 21,
        numeroPatrimonio: 'PAT-21',
        tagInterna: null,
        categoria: 'Nobreak',
        fabricanteModelo: 'APC',
        statusOperacional: 'EM_MANUTENCAO',
        avaliavel: false,
        motivoBloqueio: 'Equipamento em manutenção técnica',
      },
    ]);
    await fixture.whenStable();

    // 1 toque no botão "Com Defeito"
    const btnDefeito = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Com Defeito');
    btnDefeito?.click();
    await fixture.whenStable();

    const btnFinalizar = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Finalizar Checklist');
    btnFinalizar?.click();
    await fixture.whenStable();

    const postChk = httpMock.expectOne('/api/v1/checklists');
    expect(postChk.request.method).toBe('POST');
    expect(postChk.request.body).toEqual({
      idLaboratorio: 1,
      observacoesGerais: null,
      itens: [
        {
          idEquipamento: 20,
          statusAvaliado: 'COM_DEFEITO',
          observacaoTecnica: null,
        },
      ],
    });

    const literalPopup =
      'Identificamos falhas em 1 equipamento(s). Deseja gerar chamados de manutenção automaticamente para estes itens?';
    postChk.flush({
      checklist: {
        id: 77,
        idLaboratorio: 1,
        laboratorioNome: 'Lab Informática 1',
        laboratorioBloco: 'Bloco A',
        laboratorioSala: '101',
        idResponsavel: 5,
        responsavelNome: 'Prof. Teste',
        dataHoraChecklist: '2026-12-08T12:00:00Z',
        observacoesGerais: null,
        totalItens: 1,
        totalOperacionais: 0,
        totalDefeitos: 1,
        totalAusentes: 0,
        itens: [],
      },
      quantidadeFalhas: 1,
      mensagemPopUpFalhas: literalPopup,
      equipamentosComDefeitoIds: [20],
    });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(literalPopup);

    const btnGerar = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Gerar Chamados Agora');
    btnGerar?.click();
    await fixture.whenStable();

    const postGerar = httpMock.expectOne('/api/v1/checklists/77/gerar-chamados');
    expect(postGerar.request.method).toBe('POST');
    postGerar.flush({
      checklistId: 77,
      chamadosCriados: [
        {
          idChamado: 99,
          protocolo: 'CHM-20261208-001',
          idEquipamento: 20,
          identificacaoEquipamento: 'Monitor (PAT-20)',
        },
      ],
      equipamentosIgnoradosJaAbertos: [],
    });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('CHM-20261208-001');
  });
});
