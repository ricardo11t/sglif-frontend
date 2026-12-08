import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PerfilAcesso } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';
import { HomologService } from '../homolog/homolog.service';
import { LoadingService } from '../services/loading.service';
import { ThemeService } from '../theme/theme.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ToastService } from '../../shared/services/toast.service';

type NavIconName =
  | 'home'
  | 'dashboard'
  | 'users'
  | 'upload'
  | 'building'
  | 'key'
  | 'box'
  | 'clipboard'
  | 'ticket'
  | 'wrench'
  | 'shield'
  | 'globe';

interface NavItem {
  label: string;
  route: string;
  icon: NavIconName;
  roles: readonly PerfilAcesso[];
  exact?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Início',
    route: '/inicio',
    icon: 'home',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: true,
  },
  {
    label: 'Dashboard',
    route: '/dashboard',
    icon: 'dashboard',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Usuários',
    route: '/usuarios',
    icon: 'users',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Importar Usuários',
    route: '/usuarios/importacao',
    icon: 'upload',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Laboratórios',
    route: '/laboratorios',
    icon: 'building',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: false,
  },
  {
    label: 'Solicitações de Acesso',
    route: '/solicitacoes-acesso',
    icon: 'key',
    roles: ['ADMINISTRADOR', 'DOCENTE'],
    exact: false,
  },
  {
    label: 'Inventário',
    route: '/inventario',
    icon: 'box',
    roles: ['ADMINISTRADOR', 'TECNICO', 'DOCENTE'],
    exact: false,
  },
  {
    label: 'Checklist',
    route: '/checklist',
    icon: 'clipboard',
    roles: ['ADMINISTRADOR', 'TECNICO', 'DOCENTE'],
    exact: false,
  },
  {
    label: 'Chamados',
    route: '/chamados',
    icon: 'ticket',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: false,
  },
  {
    label: 'Ordens de Serviço',
    route: '/ordens-servico',
    icon: 'wrench',
    roles: ['ADMINISTRADOR', 'TECNICO'],
    exact: false,
  },
  {
    label: 'Auditoria',
    route: '/auditoria',
    icon: 'shield',
    roles: ['ADMINISTRADOR'],
    exact: true,
  },
  {
    label: 'Portal Público',
    route: '/portal-publico',
    icon: 'globe',
    roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'],
    exact: true,
  },
];

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBadgeComponent],
  template: `
    <div class="flex min-h-dvh w-full flex-col bg-[var(--bg)] text-[var(--fg)] md:flex-row">
      @if (loadingService.isLoading()) {
        <div
          class="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-[#4ade80]"
          role="progressbar"
          aria-label="Carregando solicitação"
        ></div>
      }

      <!-- Mobile top bar (21st.dev MobileSidebar) -->
      <div
        class="flex h-14 w-full items-center justify-between border-b border-[var(--border)] bg-[var(--card)] px-4 md:hidden"
      >
        <a routerLink="/inicio" class="flex items-center gap-2.5">
          <div
            class="h-6 w-7 shrink-0 rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-[#006139] text-center text-[11px] font-bold leading-6 text-[#dee8e3]"
          >
            IF
          </div>
          <span class="text-sm font-semibold tracking-tight text-[var(--fg)]">SGLIF</span>
        </a>

        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="themeService.toggle()"
            class="grid h-9 w-9 place-items-center rounded-lg border border-[var(--border)] bg-[var(--secondary)] text-[var(--fg)] transition hover:bg-[var(--accent)]"
            [attr.aria-label]="themeService.isDark() ? 'Mudar para tema claro' : 'Mudar para tema escuro'"
          >
            @if (themeService.isDark()) {
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            } @else {
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            }
          </button>

          <button
            type="button"
            class="grid h-9 w-9 place-items-center rounded-lg border border-[var(--border)] bg-[var(--secondary)] text-[var(--fg)]"
            (click)="toggleMobileMenu()"
            aria-label="Abrir menu"
          >
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="4" x2="20" y1="6" y2="6" />
              <line x1="4" x2="20" y1="12" y2="12" />
              <line x1="4" x2="20" y1="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile fullscreen drawer -->
      @if (mobileMenuOpen()) {
        <div
          class="fixed inset-0 z-[100] flex h-full w-full flex-col justify-between bg-[var(--card)] p-6 text-[var(--fg)] animate-fade-in md:hidden"
          role="dialog"
          aria-label="Menu principal mobile"
        >
          <div class="flex flex-col overflow-y-auto">
            <div class="flex items-center justify-between">
              <a routerLink="/inicio" class="flex items-center gap-2.5" (click)="closeMobileMenu()">
                <div
                  class="h-6 w-7 shrink-0 rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-[#006139] text-center text-[11px] font-bold leading-6 text-[#dee8e3]"
                >
                  IF
                </div>
                <span class="text-sm font-semibold text-[var(--fg)]">SGLIF • IFCE</span>
              </a>
              <button
                type="button"
                (click)="closeMobileMenu()"
                class="grid h-9 w-9 place-items-center rounded-lg border border-[var(--border)] text-[var(--fg)]"
                aria-label="Fechar menu"
              >
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <nav class="mt-6 flex flex-col gap-1.5" aria-label="Navegação mobile">
              @for (item of visibleNavItems(); track item.route) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="bg-[#006139]/15 text-[#006139] dark:text-[#4ade80] font-semibold"
                  [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
                  class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--fg)] transition hover:bg-[var(--accent)]"
                  (click)="closeMobileMenu()"
                >
                  @switch (item.icon) {
                    @case ('home') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                    }
                    @case ('dashboard') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>
                    }
                    @case ('users') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    }
                    @case ('upload') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                    }
                    @case ('building') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>
                    }
                    @case ('key') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>
                    }
                    @case ('box') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                    }
                    @case ('clipboard') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>
                    }
                    @case ('ticket') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2m0 10v2m0-8v2"/></svg>
                    }
                    @case ('wrench') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                    }
                    @case ('shield') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>
                    }
                    @case ('globe') {
                      <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                    }
                  }
                  <span>{{ item.label }}</span>
                </a>
              }
            </nav>
          </div>

          <div class="mt-6 border-t border-[var(--border)] pt-4">
            @if (currentUser(); as user) {
              <div class="mb-3 flex items-center gap-3">
                <span
                  class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#006139] text-xs font-semibold text-[#dee8e3]"
                >
                  {{ initials(user.nomeCompleto) }}
                </span>
                <div class="min-w-0">
                  <p class="truncate text-sm font-medium">{{ user.nomeCompleto }}</p>
                  <p class="truncate text-xs text-[var(--muted-fg)]">{{ user.emailInstitucional }}</p>
                </div>
              </div>
              <div class="flex gap-2">
                <a
                  routerLink="/alterar-senha"
                  (click)="closeMobileMenu()"
                  class="flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-center text-xs font-medium hover:bg-[var(--accent)]"
                >
                  Alterar Senha
                </a>
                <button
                  type="button"
                  (click)="logout()"
                  class="flex-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-500"
                >
                  Sair
                </button>
              </div>
            }
          </div>
        </div>
      }

      <!-- Desktop collapsible Sidebar (21st.dev DesktopSidebar ported to Angular Signals + CSS) -->
      <aside
        class="sticky top-0 hidden h-dvh shrink-0 flex-col justify-between overflow-x-hidden border-r border-[var(--border)] bg-[var(--muted)] px-3 py-4 transition-[width] duration-200 ease-out md:flex"
        [class.w-[268px]]="sidebarExpanded()"
        [class.w-[68px]]="!sidebarExpanded()"
        (mouseenter)="sidebarExpanded.set(true)"
        (mouseleave)="sidebarExpanded.set(false)"
        aria-label="Menu principal"
      >
        <div class="flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
          <!-- Brand Logo / LogoIcon -->
          <a
            routerLink="/inicio"
            class="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-sm font-medium text-[var(--fg)]"
          >
            <div
              class="grid h-7 w-8 shrink-0 place-items-center rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-[#006139] text-xs font-bold text-[#dee8e3]"
            >
              IF
            </div>
            <div
              class="overflow-hidden whitespace-nowrap transition-opacity duration-150"
              [class.opacity-100]="sidebarExpanded()"
              [class.opacity-0]="!sidebarExpanded()"
              [class.w-0]="!sidebarExpanded()"
            >
              <span class="block text-sm font-semibold leading-tight tracking-tight">SGLIF</span>
              <span class="block text-[11px] text-[var(--muted-fg)]">Laboratórios IFCE</span>
            </div>
          </a>

          <!-- Navigation Links -->
          <nav class="mt-6 flex flex-col gap-1" aria-label="Navegação lateral">
            @for (item of visibleNavItems(); track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-[#006139]/15 text-[#006139] dark:bg-[#006139]/25 dark:text-[#4ade80] font-semibold"
                [routerLinkActiveOptions]="{ exact: item.exact ?? false }"
                class="group/sidebar flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-[var(--muted-fg)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--fg)]"
                [attr.title]="!sidebarExpanded() ? item.label : null"
              >
                @switch (item.icon) {
                  @case ('home') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  }
                  @case ('dashboard') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>
                  }
                  @case ('users') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  }
                  @case ('upload') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                  }
                  @case ('building') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg>
                  }
                  @case ('key') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>
                  }
                  @case ('box') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                  }
                  @case ('clipboard') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>
                  }
                  @case ('ticket') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2m0 10v2m0-8v2"/></svg>
                  }
                  @case ('wrench') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                  }
                  @case ('shield') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>
                  }
                  @case ('globe') {
                    <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                  }
                }
                <span
                  class="whitespace-nowrap text-sm transition-all duration-150 group-hover/sidebar:translate-x-1"
                  [class.opacity-100]="sidebarExpanded()"
                  [class.opacity-0]="!sidebarExpanded()"
                  [class.w-0]="!sidebarExpanded()"
                  [class.overflow-hidden]="!sidebarExpanded()"
                >
                  {{ item.label }}
                </span>
              </a>
            }
          </nav>
        </div>

        <!-- Bottom utilities: Theme Switch + User + Logout -->
        <div class="mt-4 flex flex-col gap-2 border-t border-[var(--border)] pt-3">
          <button
            type="button"
            (click)="themeService.toggle()"
            class="group/sidebar flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-[var(--muted-fg)] transition hover:bg-[var(--accent)] hover:text-[var(--fg)]"
            [attr.title]="!sidebarExpanded() ? (themeService.isDark() ? 'Tema Claro' : 'Tema Escuro') : null"
          >
            <span class="grid h-5 w-5 shrink-0 place-items-center">
              @if (themeService.isDark()) {
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              } @else {
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              }
            </span>
            <span
              class="whitespace-nowrap text-xs font-medium transition-all duration-150"
              [class.opacity-100]="sidebarExpanded()"
              [class.opacity-0]="!sidebarExpanded()"
              [class.w-0]="!sidebarExpanded()"
              [class.overflow-hidden]="!sidebarExpanded()"
            >
              {{ themeService.isDark() ? 'Tema Claro' : 'Tema Escuro' }}
            </span>
          </button>

          @if (currentUser(); as user) {
            <a
              routerLink="/alterar-senha"
              class="group/sidebar flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-[var(--accent)]"
              [attr.title]="!sidebarExpanded() ? user.nomeCompleto : null"
            >
              <span
                class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#006139] text-[11px] font-semibold text-[#dee8e3]"
              >
                {{ initials(user.nomeCompleto) }}
              </span>
              <div
                class="min-w-0 overflow-hidden transition-opacity duration-150"
                [class.opacity-100]="sidebarExpanded()"
                [class.opacity-0]="!sidebarExpanded()"
                [class.w-0]="!sidebarExpanded()"
              >
                <p class="truncate text-xs font-semibold text-[var(--fg)]">{{ user.nomeCompleto }}</p>
                <div class="mt-0.5 flex items-center gap-1.5">
                  <app-status-badge [status]="user.perfilAcesso" />
                </div>
              </div>
            </a>

            <button
              type="button"
              (click)="logout()"
              class="group/sidebar flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-rose-500 transition hover:bg-rose-500/10"
              [attr.title]="!sidebarExpanded() ? 'Sair' : null"
            >
              <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
              <span
                class="whitespace-nowrap text-xs font-medium transition-all duration-150 group-hover/sidebar:translate-x-1"
                [class.opacity-100]="sidebarExpanded()"
                [class.opacity-0]="!sidebarExpanded()"
                [class.w-0]="!sidebarExpanded()"
                [class.overflow-hidden]="!sidebarExpanded()"
              >
                Sair
              </span>
            </button>
          }
        </div>
      </aside>

      <!-- Main content container -->
      <div class="flex min-w-0 flex-1 flex-col md:pt-2 md:pr-2">
        <div
          class="flex min-h-full flex-1 flex-col overflow-hidden border-[var(--border)] bg-[var(--bg)] md:rounded-tl-2xl md:border-t md:border-l"
        >
          @if (homologService.isHomologActive()) {
            <div
              class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-700 dark:text-amber-300 sm:px-6"
              role="status"
            >
              <div class="flex items-center gap-2 font-medium">
                <span class="h-2 w-2 rounded-full bg-amber-400"></span>
                <span>Ambiente de Homologação ativo — exibindo exclusivamente dados fictícios isolados.</span>
              </div>
              <button
                type="button"
                (click)="sairHomologacao()"
                class="rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold transition hover:bg-amber-500/25"
              >
                Sair da Homologação
              </button>
            </div>
          }

          <main class="flex-1 p-4 sm:p-6 lg:p-8">
            <router-outlet />
          </main>
        </div>
      </div>
    </div>
  `,
})
export class AppShellComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  protected readonly loadingService = inject(LoadingService);
  protected readonly themeService = inject(ThemeService);
  protected readonly homologService = inject(HomologService);

  protected readonly currentUser = this.authService.currentUser;
  protected readonly mobileMenuOpen = signal(false);
  protected readonly sidebarExpanded = signal(false);

  protected readonly visibleNavItems = computed(() => {
    const role = this.currentUser()?.perfilAcesso;
    if (!role) {
      return [];
    }
    return NAV_ITEMS.filter((item) => item.roles.includes(role));
  });

  ngOnInit(): void {
    this.homologService.loadStatus().subscribe({ error: () => undefined });
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  protected initials(nome: string): string {
    const parts = nome.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'IF';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  protected sairHomologacao(): void {
    this.homologService.sair().subscribe({
      next: () => {
        this.authService.clearSession();
        this.toastService.info('Você saiu do ambiente de homologação.');
        void this.router.navigate(['/login']);
      },
      error: () => {
        this.authService.clearSession();
        void this.router.navigate(['/login']);
      },
    });
  }

  protected logout(): void {
    this.closeMobileMenu();
    this.authService.logout().subscribe({
      next: () => {
        this.toastService.info('Sessão encerrada com segurança.');
        void this.router.navigate(['/login']);
      },
      error: () => {
        this.authService.clearSession();
        void this.router.navigate(['/login']);
      },
    });
  }
}
