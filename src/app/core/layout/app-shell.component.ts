import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PerfilAcesso } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { LoadingService } from '../services/loading.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ToastService } from '../../shared/services/toast.service';

interface NavItem {
  label: string;
  route: string;
  roles: readonly PerfilAcesso[];
  exact?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Início',
    route: '/inicio',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: true,
  },
  {
    label: 'Dashboard',
    route: '/dashboard',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Usuários',
    route: '/usuarios',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Importar Usuários',
    route: '/usuarios/importacao',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Laboratórios',
    route: '/laboratorios',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: false,
  },
  {
    label: 'Solicitações de Acesso',
    route: '/solicitacoes-acesso',
    roles: ['ADMINISTRADOR', 'DOCENTE'],
    exact: false,
  },
  {
    label: 'Inventário',
    route: '/inventario',
    roles: ['ADMINISTRADOR', 'TECNICO', 'DOCENTE'],
    exact: false,
  },
  {
    label: 'Checklist',
    route: '/checklist',
    roles: ['ADMINISTRADOR', 'TECNICO', 'DOCENTE'],
    exact: false,
  },
  {
    label: 'Chamados',
    route: '/chamados',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: false,
  },
  {
    label: 'Ordens de Serviço',
    route: '/ordens-servico',
    roles: ['ADMINISTRADOR', 'TECNICO'],
    exact: false,
  },
  {
    label: 'Auditoria',
    route: '/auditoria',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Portal Público',
    route: '/portal-publico',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: true,
  },
];

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent],
  template: `
    <div class="min-h-screen bg-slate-50 text-slate-900">
      @if (loadingService.isLoading()) {
        <div
          class="fixed inset-x-0 top-0 z-50 h-1 animate-pulse bg-ifce-600"
          role="progressbar"
          aria-label="Carregando solicitação"
        ></div>
      }

      @if (mobileMenuOpen()) {
        <div
          class="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          (click)="closeMobileMenu()"
          aria-hidden="true"
        ></div>
      }

      <div class="flex min-h-screen">
        <aside
          class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0"
          [class.translate-x-0]="mobileMenuOpen()"
          [class.-translate-x-full]="!mobileMenuOpen()"
          aria-label="Menu principal"
        >
          <div
            class="flex h-16 items-center justify-between border-b border-slate-200 bg-ifce-700 px-5 text-white"
          >
            <a routerLink="/inicio" class="flex items-center gap-2.5" (click)="closeMobileMenu()">
              <span
                class="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-sm font-bold tracking-tight"
              >
                IF
              </span>
              <div class="leading-tight">
                <span class="block text-sm font-bold tracking-wide">SGLIF</span>
                <span class="block text-[11px] text-ifce-100">Laboratórios IFCE</span>
              </div>
            </a>

            <button
              type="button"
              class="rounded-md p-1 text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
              (click)="closeMobileMenu()"
              aria-label="Fechar menu"
            >
              ✕
            </button>
          </div>

          <nav class="flex-1 space-y-1 p-3">
            @for (item of visibleNavItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-ifce-50 text-ifce-800 font-semibold ring-1 ring-ifce-200"
                [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
                class="flex items-center rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                (click)="closeMobileMenu()"
              >
                {{ item.label }}
              </a>
            }
          </nav>

          @if (currentUser(); as user) {
            <div class="border-t border-slate-200 p-4">
              <div class="rounded-xl bg-slate-50 p-3">
                <p class="truncate text-sm font-semibold text-slate-900">{{ user.nomeCompleto }}</p>
                <p class="truncate text-xs text-slate-500">{{ user.emailInstitucional }}</p>
                <div class="mt-2">
                  <app-status-badge [status]="user.perfilAcesso" />
                </div>
              </div>

              <div class="mt-3 flex flex-col gap-1.5">
                <a
                  routerLink="/alterar-senha"
                  class="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  (click)="closeMobileMenu()"
                >
                  Alterar Senha
                </a>
                <button
                  type="button"
                  class="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                  [disabled]="loggingOut()"
                  (click)="onLogout()"
                >
                  @if (loggingOut()) {
                    Saindo...
                  } @else {
                    Sair do Sistema
                  }
                </button>
              </div>
            </div>
          }
        </aside>

        <div class="flex min-w-0 flex-1 flex-col">
          <header
            class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6"
          >
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
                (click)="toggleMobileMenu()"
                aria-label="Abrir menu de navegação"
              >
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </button>

              <div>
                <p class="text-sm font-semibold text-slate-900">
                  Sistema de Gestão de Laboratórios do IFCE
                </p>
                <p class="hidden text-xs text-slate-500 sm:block">Gestão e Indicadores • Fase 4</p>
              </div>
            </div>

            @if (currentUser(); as user) {
              <div class="hidden items-center gap-3 sm:flex">
                <span class="text-xs text-slate-500">
                  Matrícula: <strong class="text-slate-700">{{ user.matriculaSiape }}</strong>
                </span>
                <app-status-badge [status]="user.perfilAcesso" />
              </div>
            }
          </header>

          <main class="flex-1 p-4 sm:p-6 lg:p-8">
            <div class="mx-auto max-w-7xl">
              <router-outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  `,
})
export class AppShellComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  protected readonly loadingService = inject(LoadingService);

  protected readonly currentUser = this.authService.currentUser;
  protected readonly mobileMenuOpen = signal(false);
  protected readonly loggingOut = signal(false);

  protected readonly visibleNavItems = computed(() => {
    const perfil = this.authService.perfil();
    if (!perfil) {
      return [];
    }
    return NAV_ITEMS.filter((item) => item.roles.includes(perfil));
  });

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected onLogout(): void {
    if (this.loggingOut()) {
      return;
    }

    this.loggingOut.set(true);
    this.authService.logout().subscribe({
      next: () => {
        this.loggingOut.set(false);
        this.closeMobileMenu();
        this.toastService.info('Sessão encerrada com segurança.');
        void this.router.navigate(['/login']);
      },
      error: () => {
        this.loggingOut.set(false);
        this.closeMobileMenu();
        void this.router.navigate(['/login']);
      },
    });
  }
}
