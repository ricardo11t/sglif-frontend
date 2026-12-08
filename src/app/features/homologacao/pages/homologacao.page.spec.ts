import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomologacaoPage } from './homologacao.page';

describe('HomologacaoPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomologacaoPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve validar token no backend e exibir botão para entrar no ambiente de homologação', async () => {
    const fixture = TestBed.createComponent(HomologacaoPage);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/homolog/status').flush({
      habilitado: true,
      ativo: false,
      credenciaisDemo: [],
    });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const tokenInput = el.querySelector('#homolog-token') as HTMLInputElement;
    tokenInput.value = 'SGLIF-HOMOLOG-2026';
    tokenInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const req = httpMock.expectOne('/api/v1/homolog/validar');
    expect(req.request.body).toEqual({ token: 'SGLIF-HOMOLOG-2026' });
    req.flush({
      habilitado: true,
      ativo: true,
      credenciaisDemo: [
        {
          perfil: 'ADMINISTRADOR',
          email: 'admin.homolog@ifce.edu.br',
          matricula: 'SIAPE-HMG-01',
          senha: 'Homolog@2026',
        },
      ],
    });
    await fixture.whenStable();

    expect(el.textContent).toContain('Entrar no Ambiente de Homologação');
    expect(el.textContent).toContain('admin.homolog@ifce.edu.br');
  });
});
