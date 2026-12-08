import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { LoginPage } from './login.page';

@Component({
  selector: 'app-dummy-inicio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>Início</p>`,
})
class DummyInicioComponent {}

describe('LoginPage', () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: LoginPage },
          { path: 'inicio', component: DummyInicioComponent },
        ]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create('/login');
  });

  afterEach(() => {
    httpMock.verify();
  });

  async function submitCredentials(login: string, senha: string) {
    const host = harness.routeNativeElement as HTMLElement;
    const loginInput = host.querySelector('#login') as HTMLInputElement;
    const senhaInput = host.querySelector('#senha') as HTMLInputElement;
    const form = host.querySelector('form') as HTMLFormElement;

    loginInput.value = login;
    loginInput.dispatchEvent(new Event('input'));
    senhaInput.value = senha;
    senhaInput.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();

    form.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();

    return host;
  }

  it('deve exibir mensagem UC00-E1 em credenciais inválidas (HTTP 401)', async () => {
    const host = await submitCredentials('docente@ifce.edu.br', 'errada');

    const req = httpMock.expectOne('/api/v1/auth/login');
    req.flush(
      {
        status: 401,
        title: 'Não autenticado',
        detail: 'Usuário ou senha inválidos',
        code: 'INVALID_CREDENTIALS',
      },
      { status: 401, statusText: 'Unauthorized' },
    );

    await harness.fixture.whenStable();
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Usuário ou senha inválidos');
  });

  it('deve exibir aviso de conta inativa UC00-E2 quando backend retornar HTTP 403', async () => {
    const host = await submitCredentials('inativo@ifce.edu.br', 'Senha1234');

    const req = httpMock.expectOne('/api/v1/auth/login');
    req.flush(
      {
        status: 403,
        title: 'Acesso negado',
        detail: 'Sua conta encontra-se inativa. Procure a administração.',
        code: 'USER_INACTIVE',
      },
      { status: 403, statusText: 'Forbidden' },
    );

    await harness.fixture.whenStable();
    const alert = host.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Conta Inativa');
    expect(alert?.textContent).toContain('Sua conta encontra-se inativa. Procure a administração.');
    expect(router.url).toBe('/login');
  });

  it('deve navegar para /inicio após login válido', async () => {
    await submitCredentials('admin@ifce.edu.br', 'SenhaForte123');

    const req = httpMock.expectOne('/api/v1/auth/login');
    req.flush({
      accessToken: 'token-ok',
      tokenType: 'Bearer',
      expiresIn: 900,
      usuario: {
        id: 1,
        nomeCompleto: 'Admin',
        matriculaSiape: '100001',
        emailInstitucional: 'admin@ifce.edu.br',
        perfilAcesso: 'ADMINISTRADOR',
        statusConta: 'ATIVO',
      },
    });

    await harness.fixture.whenStable();
    expect(router.url).toBe('/inicio');
  });

  it('deve exibir link para o Portal Público apontando para /portal-publico', () => {
    const host = harness.routeNativeElement as HTMLElement;
    const portalLink = host.querySelector('a[href="/portal-publico"]');

    expect(portalLink).not.toBeNull();
    expect(portalLink?.textContent).toContain(
      'Consultar Disponibilidade dos Laboratórios (Portal Público)',
    );
  });
});
