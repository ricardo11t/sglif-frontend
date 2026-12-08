import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { FileUploadReportComponent } from '../../../shared/components/file-upload-report.component';
import { UsuariosImportPage } from './usuarios-import.page';

describe('UsuariosImportPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UsuariosImportPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve exibir relatório detalhado por linha/coluna quando importação falhar atomicamente (UC01-E2)', async () => {
    const fixture = TestBed.createComponent(UsuariosImportPage);
    await fixture.whenStable();

    const fileUploadDebug = fixture.debugElement.query(By.directive(FileUploadReportComponent));
    const file = new File(['nome_completo\nTeste'], 'docentes.csv', { type: 'text/csv' });

    fileUploadDebug.triggerEventHandler('fileSelected', file);
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/v1/usuarios/importacao');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBe(true);

    req.flush(
      {
        status: 422,
        title: 'Erro de validação na importação',
        detail: 'Falha na validação da planilha de importação. Nenhum usuário foi inserido.',
        code: 'IMPORT_VALIDATION_FAILED',
        totalLinhas: 4,
        erros: [
          {
            linha: 3,
            coluna: 'email_institucional',
            valor: 'aluno@gmail.com',
            mensagem: 'Domínio de e-mail não pertence ao IFCE.',
          },
          {
            linha: 4,
            coluna: 'perfil_acesso',
            valor: 'ADMINISTRADOR',
            mensagem: 'Importação em lote permite apenas ALUNO, DOCENTE ou TECNICO.',
          },
        ],
      },
      { status: 422, statusText: 'Unprocessable Content' },
    );

    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Nenhum usuário foi inserido');
    expect(text).toContain('Linha 3');
    expect(text).toContain('email_institucional');
    expect(text).toContain('aluno@gmail.com');
    expect(text).toContain('Domínio de e-mail não pertence ao IFCE.');
    expect(text).toContain('Linha 4');
    expect(text).toContain('perfil_acesso');
  });

  it('deve exibir usuários importados quando o lote for válido (HTTP 201)', async () => {
    const fixture = TestBed.createComponent(UsuariosImportPage);
    await fixture.whenStable();

    const fileUploadDebug = fixture.debugElement.query(By.directive(FileUploadReportComponent));
    const file = new File(['csv'], 'turma.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });

    fileUploadDebug.triggerEventHandler('fileSelected', file);
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/v1/usuarios/importacao');
    req.flush({
      totalImportados: 1,
      usuarios: [
        {
          id: 22,
          nomeCompleto: 'Prof. Carlos Lima',
          matriculaSiape: '987654',
          emailInstitucional: 'carlos.lima@ifce.edu.br',
          perfilAcesso: 'DOCENTE',
          statusConta: 'ATIVO',
          dataCadastro: '2026-12-07T12:00:00Z',
          atualizadoEm: '2026-12-07T12:00:00Z',
        },
      ],
    });

    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('1 usuário(s) cadastrado(s)');
    expect(text).toContain('Prof. Carlos Lima');
    expect(text).toContain('carlos.lima@ifce.edu.br');
  });

  it('deve bloquear localmente arquivo com extensão não suportada antes de enviar requisição', async () => {
    const fixture = TestBed.createComponent(UsuariosImportPage);
    await fixture.whenStable();

    const fileInput = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const invalidFile = new File(['abc'], 'invalido.txt', { type: 'text/plain' });

    Object.defineProperty(fileInput, 'files', {
      value: {
        0: invalidFile,
        length: 1,
        item: (index: number) => (index === 0 ? invalidFile : null),
      },
      configurable: true,
    });
    fileInput.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    httpMock.expectNone('/api/v1/usuarios/importacao');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Formato de arquivo inválido');
  });
});
