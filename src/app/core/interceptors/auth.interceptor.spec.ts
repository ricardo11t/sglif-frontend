import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { AuthTokenResponse } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { authInterceptor } from './auth.interceptor';

const INITIAL_AUTH: AuthTokenResponse = {
  accessToken: 'expired-token',
  tokenType: 'Bearer',
  expiresIn: 900,
  usuario: {
    id: 1,
    nomeCompleto: 'Admin SGLIF',
    matriculaSiape: '100001',
    emailInstitucional: 'admin@ifce.edu.br',
    perfilAcesso: 'ADMINISTRADOR',
    statusConta: 'ATIVO',
  },
};

const REFRESHED_AUTH: AuthTokenResponse = {
  ...INITIAL_AUTH,
  accessToken: 'fresh-token-456',
};

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deve anexar Authorization Bearer em rotas protegidas e omitir em /auth/login e /auth/refresh', async () => {
    const loginPromise = firstValueFrom(
      authService.login({ login: 'admin@ifce.edu.br', senha: '123' }),
    );
    const loginReq = httpMock.expectOne('/api/v1/auth/login');
    expect(loginReq.request.headers.has('Authorization')).toBe(false);
    loginReq.flush(INITIAL_AUTH);
    await loginPromise;

    const usersPromise = firstValueFrom(http.get('/api/v1/usuarios'));
    const usersReq = httpMock.expectOne('/api/v1/usuarios');
    expect(usersReq.request.headers.get('Authorization')).toBe('Bearer expired-token');
    usersReq.flush({ content: [] });
    await usersPromise;
  });

  it('deve executar refresh single-flight ao receber 401 e reenviar requisições com o novo token', async () => {
    const loginPromise = firstValueFrom(
      authService.login({ login: 'admin@ifce.edu.br', senha: '123' }),
    );
    httpMock.expectOne('/api/v1/auth/login').flush(INITIAL_AUTH);
    await loginPromise;

    const p1 = firstValueFrom(http.get('/api/v1/laboratorios'));
    const p2 = firstValueFrom(http.get('/api/v1/auditoria'));

    const labReq1 = httpMock.expectOne('/api/v1/laboratorios');
    const audReq1 = httpMock.expectOne('/api/v1/auditoria');

    labReq1.flush({ detail: 'Token expirado' }, { status: 401, statusText: 'Unauthorized' });
    audReq1.flush({ detail: 'Token expirado' }, { status: 401, statusText: 'Unauthorized' });

    const refreshReqs = httpMock.match('/api/v1/auth/refresh');
    expect(refreshReqs).toHaveLength(1);
    refreshReqs[0].flush(REFRESHED_AUTH);

    const labReq2 = httpMock.expectOne('/api/v1/laboratorios');
    const audReq2 = httpMock.expectOne('/api/v1/auditoria');
    expect(labReq2.request.headers.get('Authorization')).toBe('Bearer fresh-token-456');
    expect(audReq2.request.headers.get('Authorization')).toBe('Bearer fresh-token-456');

    labReq2.flush({ content: [] });
    audReq2.flush({ content: [] });

    await Promise.all([p1, p2]);
  });

  it('deve limpar sessão e redirecionar para /login quando o refresh falhar após 401', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const loginPromise = firstValueFrom(
      authService.login({ login: 'admin@ifce.edu.br', senha: '123' }),
    );
    httpMock.expectOne('/api/v1/auth/login').flush(INITIAL_AUTH);
    await loginPromise;

    const reqPromise = firstValueFrom(http.get('/api/v1/usuarios')).catch((e) => e);
    httpMock
      .expectOne('/api/v1/usuarios')
      .flush({ detail: 'Sessão inválida' }, { status: 401, statusText: 'Unauthorized' });

    httpMock
      .expectOne('/api/v1/auth/refresh')
      .flush({ detail: 'Refresh revogado' }, { status: 401, statusText: 'Unauthorized' });

    const result = await reqPromise;
    expect(result.status).toBe(401);
    expect(authService.isAuthenticated()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('não deve anexar Authorization Bearer em /api/v1/public/laboratorios mesmo com usuário autenticado', async () => {
    const loginPromise = firstValueFrom(
      authService.login({ login: 'admin@ifce.edu.br', senha: '123' }),
    );
    httpMock.expectOne('/api/v1/auth/login').flush(INITIAL_AUTH);
    await loginPromise;

    expect(authService.isAuthenticated()).toBe(true);

    const publicPromise = firstValueFrom(http.get('/api/v1/public/laboratorios'));
    const publicReq = httpMock.expectOne('/api/v1/public/laboratorios');
    expect(publicReq.request.headers.has('Authorization')).toBe(false);
    publicReq.flush({ content: [] });

    await publicPromise;
  });

  it('não deve acionar refresh nem redirecionar para /login quando /api/v1/public/laboratorios retornar 401', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const refreshSpy = vi.spyOn(authService, 'refresh');

    const loginPromise = firstValueFrom(
      authService.login({ login: 'admin@ifce.edu.br', senha: '123' }),
    );
    httpMock.expectOne('/api/v1/auth/login').flush(INITIAL_AUTH);
    await loginPromise;

    const reqPromise = firstValueFrom(http.get('/api/v1/public/laboratorios')).catch((e) => e);
    const publicReq = httpMock.expectOne('/api/v1/public/laboratorios');
    expect(publicReq.request.headers.has('Authorization')).toBe(false);
    publicReq.flush({ detail: 'Não autorizado' }, { status: 401, statusText: 'Unauthorized' });

    httpMock.expectNone('/api/v1/auth/refresh');

    const result = await reqPromise;
    expect(result.status).toBe(401);
    expect(refreshSpy).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(authService.isAuthenticated()).toBe(true);
  });
});
