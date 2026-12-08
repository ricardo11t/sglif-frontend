import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { PerfilAcesso } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { DisciplinaFormModalComponent } from '../components/disciplina-form-modal.component';
import { LaboratorioVinculosPage } from './laboratorio-vinculos.page';

describe('LaboratorioVinculosPage', () => {
  let httpMock: HttpTestingController;
  const perfilSignal = signal<PerfilAcesso | null>('ADMINISTRADOR');

  beforeEach(async () => {
    perfilSignal.set('ADMINISTRADOR');

    await TestBed.configureTestingModule({
      imports: [LaboratorioVinculosPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '10' }),
            },
          },
        },
        {
          provide: AuthService,
          useValue: {
            perfil: perfilSignal.asReadonly(),
            hasAnyRole: (roles: readonly PerfilAcesso[]) => {
              const p = perfilSignal();
              return p !== null && roles.includes(p);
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

  function flushInitialAdminLoads() {
    httpMock.expectOne('/api/v1/laboratorios/10').flush({
      id: 10,
      nomeIdentificacao: 'Lab de Sistemas Embarcados',
      bloco: 'Bloco B',
      sala: '202',
      curso: 'Engenharia',
      capacidadeAlunos: 24,
      statusLaboratorio: 'ATIVO',
      previsaoRetorno: null,
    });
    httpMock.expectOne('/api/v1/laboratorios/10/vinculos').flush([]);
    httpMock.expectOne('/api/v1/disciplinas?idLaboratorio=10').flush([]);
    httpMock.expectOne('/api/v1/usuarios/docentes-ativos').flush([
      {
        id: 7,
        nomeCompleto: 'Prof. Marcos Silva',
        matriculaSiape: '334455',
        emailInstitucional: 'marcos@ifce.edu.br',
      },
    ]);
  }

  it('deve exibir erro 422 UC03-E1 quando docente selecionado possuir restrições no cadastro', async () => {
    const fixture = TestBed.createComponent(LaboratorioVinculosPage);
    await fixture.whenStable();
    flushInitialAdminLoads();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const selectDocente = host.querySelector('#select-docente') as HTMLSelectElement;
    selectDocente.value = '7';
    selectDocente.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    const vincularBtn = Array.from(host.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Vincular Docente'),
    );
    vincularBtn?.click();
    await fixture.whenStable();

    const postReq = httpMock.expectOne('/api/v1/laboratorios/10/vinculos');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      idDocente: 7,
      tipoVinculo: 'RESPONSAVEL_DIRETO',
      dataInicioAcesso: null,
      dataFimAcesso: null,
    });

    postReq.flush(
      {
        status: 422,
        title: 'Regra de negócio violada',
        detail:
          'Não é possível vincular: O docente selecionado possui restrições no cadastro',
        code: 'BUSINESS_RULE_VIOLATION',
      },
      { status: 422, statusText: 'Unprocessable Content' },
    );

    await fixture.whenStable();
    expect(host.textContent).toContain(
      'Não é possível vincular: O docente selecionado possui restrições no cadastro',
    );
  });

  it('deve cadastrar disciplina (RF-03) e recarregar lista de vínculos', async () => {
    const fixture = TestBed.createComponent(LaboratorioVinculosPage);
    await fixture.whenStable();
    flushInitialAdminLoads();
    await fixture.whenStable();

    const modalDebug = fixture.debugElement.query(By.directive(DisciplinaFormModalComponent));
    modalDebug.triggerEventHandler('save', {
      codigo: 'EMB101',
      nome: 'Microcontroladores',
      periodoLetivo: '2026.1',
      idDocente: 7,
    });
    await fixture.whenStable();

    const postDisc = httpMock.expectOne('/api/v1/disciplinas');
    expect(postDisc.request.method).toBe('POST');
    expect(postDisc.request.body).toEqual({
      codigo: 'EMB101',
      nome: 'Microcontroladores',
      periodoLetivo: '2026.1',
      idDocente: 7,
      idLaboratorio: 10,
    });
    postDisc.flush({
      id: 99,
      codigo: 'EMB101',
      nome: 'Microcontroladores',
      periodoLetivo: '2026.1',
      idDocente: 7,
      nomeDocente: 'Prof. Marcos Silva',
      idLaboratorio: 10,
      ativo: true,
    });

    httpMock.expectOne('/api/v1/laboratorios/10').flush({
      id: 10,
      nomeIdentificacao: 'Lab de Sistemas Embarcados',
      bloco: 'Bloco B',
      sala: '202',
      curso: 'Engenharia',
      capacidadeAlunos: 24,
      statusLaboratorio: 'ATIVO',
      previsaoRetorno: null,
    });
    httpMock.expectOne('/api/v1/laboratorios/10/vinculos').flush([
      {
        id: 50,
        idDocente: 7,
        nomeDocente: 'Prof. Marcos Silva',
        idLaboratorio: 10,
        idDisciplina: 99,
        nomeDisciplina: 'Microcontroladores',
        tipoVinculo: 'DISCIPLINA',
        ativo: true,
        dataInicioAcesso: null,
        dataFimAcesso: null,
        dataVinculo: '2026-12-07T14:00:00Z',
      },
    ]);
    httpMock.expectOne('/api/v1/disciplinas?idLaboratorio=10').flush([
      {
        id: 99,
        codigo: 'EMB101',
        nome: 'Microcontroladores',
        periodoLetivo: '2026.1',
        idDocente: 7,
        nomeDocente: 'Prof. Marcos Silva',
        idLaboratorio: 10,
        ativo: true,
      },
    ]);

    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Prof. Marcos Silva');
    expect(text).toContain('Disciplina (RF-03)');
  });

  it('não deve consultar /api/v1/disciplinas nem exibir formulário de vínculo quando perfil for TECNICO', async () => {
    perfilSignal.set('TECNICO');
    const fixture = TestBed.createComponent(LaboratorioVinculosPage);
    await fixture.whenStable();

    httpMock.expectOne('/api/v1/laboratorios/10').flush({
      id: 10,
      nomeIdentificacao: 'Lab de Sistemas Embarcados',
      bloco: 'Bloco B',
      sala: '202',
      curso: 'Engenharia',
      capacidadeAlunos: 24,
      statusLaboratorio: 'ATIVO',
      previsaoRetorno: null,
    });
    httpMock.expectOne('/api/v1/laboratorios/10/vinculos').flush([]);
    httpMock.expectNone('/api/v1/disciplinas?idLaboratorio=10');
    httpMock.expectNone('/api/v1/usuarios/docentes-ativos');

    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Vincular Docente Responsável');
    expect(text).not.toContain('Disciplinas Vinculadas');
  });
});
