import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PerfilAcesso } from '../../core/auth/auth.models';
import { AuthService } from '../../core/auth/auth.service';
import { HasRoleDirective } from './has-role.directive';

@Component({
  selector: 'app-test-has-role-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HasRoleDirective],
  template: `
    <button *appHasRole="['ADMINISTRADOR']" data-testid="admin-btn">Gerenciar Usuários</button>
    <span *appHasRole="['DOCENTE', 'ADMINISTRADOR']" data-testid="staff-badge">
      Painel Docente/Admin
    </span>
  `,
})
class TestHostComponent {}

describe('HasRoleDirective', () => {
  const perfilSignal = signal<PerfilAcesso | null>(null);

  beforeEach(async () => {
    perfilSignal.set(null);

    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            perfil: perfilSignal.asReadonly(),
          },
        },
      ],
    }).compileComponents();
  });

  it('deve adicionar e remover elementos do DOM reativamente conforme o perfil (RNF-02)', async () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="admin-btn"]')).toBeNull();
    expect(el.querySelector('[data-testid="staff-badge"]')).toBeNull();

    perfilSignal.set('ALUNO');
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="admin-btn"]')).toBeNull();
    expect(el.querySelector('[data-testid="staff-badge"]')).toBeNull();

    perfilSignal.set('DOCENTE');
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="admin-btn"]')).toBeNull();
    expect(el.querySelector('[data-testid="staff-badge"]')).not.toBeNull();

    perfilSignal.set('ADMINISTRADOR');
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="admin-btn"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="staff-badge"]')).not.toBeNull();

    perfilSignal.set(null);
    await fixture.whenStable();
    expect(el.querySelector('[data-testid="admin-btn"]')).toBeNull();
    expect(el.querySelector('[data-testid="staff-badge"]')).toBeNull();
  });
});
