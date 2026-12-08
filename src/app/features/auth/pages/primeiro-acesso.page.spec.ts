import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PrimeiroAcessoPage } from './primeiro-acesso.page';

describe('PrimeiroAcessoPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrimeiroAcessoPage],
      providers: [
        provideRouter([{ path: 'login', component: PrimeiroAcessoPage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve concluir o fluxo em 3 etapas: solicitar código, confirmar código e ativar conta', async () => {
    const fixture = TestBed.createComponent(PrimeiroAcessoPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const emailInput = el.querySelector('#pa-email') as HTMLInputElement;
    const matInput = el.querySelector('#pa-matricula') as HTMLInputElement;
    emailInput.value = 'docente@ifce.edu.br';
    emailInput.dispatchEvent(new Event('input'));
    matInput.value = '2026999';
    matInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const req1 = httpMock.expectOne('/api/v1/auth/primeiro-acesso/solicitar');
    expect(req1.request.body).toEqual({
      emailInstitucional: 'docente@ifce.edu.br',
      matriculaSiape: '2026999',
    });
    req1.flush({ mensagem: 'Código enviado.', validadeMinutos: 15, codigoPreviewHomolog: '123456' });
    await fixture.whenStable();

    const codeInput = el.querySelector('#pa-codigo') as HTMLInputElement;
    expect(codeInput).not.toBeNull();
    codeInput.value = '123456';
    codeInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const req2 = httpMock.expectOne('/api/v1/auth/primeiro-acesso/validar-codigo');
    expect(req2.request.body.codigo).toBe('123456');
    req2.flush({ valido: true, mensagem: 'OK' });
    await fixture.whenStable();

    const pwInput = el.querySelector('#pa-senha') as HTMLInputElement;
    const confirmInput = el.querySelector('#pa-confirmar') as HTMLInputElement;
    pwInput.value = 'SenhaForte@2026';
    pwInput.dispatchEvent(new Event('input'));
    confirmInput.value = 'SenhaForte@2026';
    confirmInput.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const req3 = httpMock.expectOne('/api/v1/auth/primeiro-acesso/ativar');
    expect(req3.request.body.novaSenha).toBe('SenhaForte@2026');
    req3.flush({ ativada: true, mensagem: 'Ativada' });
  });
});
