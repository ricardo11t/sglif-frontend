import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthTokenResponse } from './auth.models';
import { AuthService } from './auth.service';

const MOCK_AUTH_RESPONSE: AuthTokenResponse = {
  accessToken: 'jwt-access-token-123',
  tokenType: 'Bearer',
  expiresIn: 900,
  usuario: {
    id: 1,
    nomeCompleto: 'Administrador IFCE',
    matriculaSiape: '100001',
    emailInstitucional: 'admin@ifce.edu.br',
    perfilAcesso: 'ADMINISTRADOR',
    statusConta: 'ATIVO',
  },
};

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve autenticar via POST /api/v1/auth/login com withCredentials e manter token apenas em memória', async () => {
    const promise = firstValueFrom(
      service.login({ login: 'admin@ifce.edu.br', senha: 'SenhaForte123' }),
    );

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush(MOCK_AUTH_RESPONSE);

    await promise;

    expect(service.isAuthenticated()).toBe(true);
    expect(service.perfil()).toBe('ADMINISTRADOR');
    expect(service.currentUser()?.emailInstitucional).toBe('admin@ifce.edu.br');
    expect(service.getAccessToken()).toBe('jwt-access-token-123');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('deve restaurar sessão no initializeSession e não falhar quando refresh retornar 401', async () => {
    const initPromise = service.initializeSession();
    const req = httpMock.expectOne('/api/v1/auth/refresh');
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ detail: 'Sessão ausente' }, { status: 401, statusText: 'Unauthorized' });

    await initPromise;

    expect(service.isAuthenticated()).toBe(false);
    expect(service.sessionInitialized()).toBe(true);
    expect(service.getAccessToken()).toBeNull();
  });

  it('deve executar refresh em modo single-flight para chamadas simultâneas', async () => {
    const p1 = firstValueFrom(service.refresh());
    const p2 = firstValueFrom(service.refresh());

    const reqs = httpMock.match('/api/v1/auth/refresh');
    expect(reqs).toHaveLength(1);
    reqs[0].flush(MOCK_AUTH_RESPONSE);

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.accessToken).toBe('jwt-access-token-123');
    expect(r2.accessToken).toBe('jwt-access-token-123');
  });

  it('deve limpar estado em memória ao executar logout', async () => {
    const loginPromise = firstValueFrom(
      service.login({ login: 'admin@ifce.edu.br', senha: 'SenhaForte123' }),
    );
    httpMock.expectOne('/api/v1/auth/login').flush(MOCK_AUTH_RESPONSE);
    await loginPromise;

    const logoutPromise = firstValueFrom(service.logout());
    const req = httpMock.expectOne('/api/v1/auth/logout');
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
    req.flush(null, { status: 204, statusText: 'No Content' });
    await logoutPromise;

    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUser()).toBeNull();
    expect(service.getAccessToken()).toBeNull();
  });

  it('deve mapear rota padrão por perfil', () => {
    expect(service.getDefaultRouteForRole('ADMINISTRADOR')).toBe('/inicio');
    expect(service.getDefaultRouteForRole('DOCENTE')).toBe('/inicio');
    expect(service.getDefaultRouteForRole('TECNICO')).toBe('/inicio');
    expect(service.getDefaultRouteForRole('ALUNO')).toBe('/inicio');
    expect(service.getDefaultRouteForRole(null)).toBe('/login');
  });
});
