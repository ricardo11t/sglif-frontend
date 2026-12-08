import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { PerfilAcesso } from '../../../core/auth/auth.models';
import { AuthService } from '../../../core/auth/auth.service';
import { LaboratorioFormModalComponent } from '../components/laboratorio-form-modal.component';
import { LaboratoriosListPage } from './laboratorios-list.page';

describe('LaboratoriosListPage', () => {
  let httpMock: HttpTestingController;
  const perfilSignal = signal<PerfilAcesso | null>('ADMINISTRADOR');

  beforeEach(async () => {
    perfilSignal.set('ADMINISTRADOR');

    await TestBed.configureTestingModule({
      imports: [LaboratoriosListPage],
      providers: [
        provideRouter([]),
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

  it('deve listar laboratórios e ocultar ações administrativas para ALUNO (RNF-02)', async () => {
    perfilSignal.set('ALUNO');
    const fixture = TestBed.createComponent(LaboratoriosListPage);
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/v1/laboratorios?page=0&size=15');
    req.flush({
      content: [
        {
          id: 1,
          nomeIdentificacao: 'Lab de Redes',
          bloco: 'Bloco A',
          sala: '104',
          curso: 'Telemática',
          capacidadeAlunos: 30,
          statusLaboratorio: 'ATIVO',
          previsaoRetorno: null,
        },
      ],
      page: 0,
      size: 15,
      totalElements: 1,
      totalPages: 1,
    });

    await fixture.whenStable();
    const html = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(html).toContain('Lab de Redes');
    expect(html).toContain('Bloco A • Sala 104');
    expect(html).not.toContain('+ Novo Laboratório');
    expect(html).not.toContain('Editar');
    expect(html).not.toContain('Vínculos');
  });

  it('deve exibir erro 409 UC02-E1 dentro do modal quando houver conflito físico Bloco/Sala', async () => {
    const fixture = TestBed.createComponent(LaboratoriosListPage);
    await fixture.whenStable();

    httpMock.expectOne('/api/v1/laboratorios?page=0&size=15').flush({
      content: [],
      page: 0,
      size: 15,
      totalElements: 0,
      totalPages: 0,
    });
    await fixture.whenStable();

    const addButton = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((btn) => btn.textContent?.includes('Novo Laboratório'));
    addButton?.click();
    await fixture.whenStable();

    const modalDebug = fixture.debugElement.query(By.directive(LaboratorioFormModalComponent));
    modalDebug.triggerEventHandler('save', {
      nomeIdentificacao: 'Lab Duplicado',
      bloco: 'Bloco A',
      sala: '104',
      curso: 'Computação',
      capacidadeAlunos: 25,
      statusLaboratorio: 'ATIVO',
      previsaoRetorno: null,
    });
    await fixture.whenStable();

    const postReq = httpMock.expectOne('/api/v1/laboratorios');
    expect(postReq.request.method).toBe('POST');
    postReq.flush(
      {
        status: 409,
        title: 'Conflito de recurso',
        detail: 'Espaço físico ocupado: O Bloco A - Sala 104 já pertence ao Lab de Redes',
        code: 'RESOURCE_CONFLICT',
      },
      { status: 409, statusText: 'Conflict' },
    );

    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(
      'Espaço físico ocupado: O Bloco A - Sala 104 já pertence ao Lab de Redes',
    );
  });
});
