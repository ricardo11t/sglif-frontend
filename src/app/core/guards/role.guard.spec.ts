import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { PerfilAcesso } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  let router: Router;
  const authenticated = signal(false);
  const currentRole = signal<PerfilAcesso | null>(null);

  const authServiceMock = {
    isAuthenticated: authenticated.asReadonly(),
    perfil: currentRole.asReadonly(),
    hasAnyRole: (roles: readonly PerfilAcesso[]) => {
      const role = currentRole();
      return role !== null && roles.includes(role);
    },
  };

  beforeEach(() => {
    authenticated.set(false);
    currentRole.set(null);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
      ],
    });

    router = TestBed.inject(Router);
  });

  function runGuard(roles: readonly PerfilAcesso[]) {
    const route = { data: { roles } } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/usuarios' } as RouterStateSnapshot;
    return TestBed.runInInjectionContext(() => roleGuard(route, state));
  }

  it('deve redirecionar para /login quando não autenticado', () => {
    const result = runGuard(['ADMINISTRADOR']);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('deve permitir acesso quando o perfil do usuário está autorizado', () => {
    authenticated.set(true);
    currentRole.set('ADMINISTRADOR');

    const result = runGuard(['ADMINISTRADOR']);
    expect(result).toBe(true);
  });

  it('deve redirecionar para /acesso-negado quando o perfil não é autorizado (RNF-02)', () => {
    authenticated.set(true);
    currentRole.set('ALUNO');

    const result = runGuard(['ADMINISTRADOR']);
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/acesso-negado');
  });
});
