import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { AUTH_PRIVATE_ROUTES, AUTH_PUBLIC_ROUTES } from './features/auth/auth.routes';

export const routes: Routes = [
  ...AUTH_PUBLIC_ROUTES,
  {
    path: 'homologacao',
    loadChildren: () =>
      import('./features/homologacao/homologacao.routes').then((m) => m.HOMOLOGACAO_ROUTES),
  },
  {
    path: 'portal-publico',
    loadChildren: () =>
      import('./features/portal-publico/portal-publico.routes').then(
        (m) => m.PORTAL_PUBLICO_ROUTES,
      ),
  },
  {
    path: '',
    loadComponent: () =>
      import('./core/layout/app-shell.component').then((m) => m.AppShellComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'inicio',
        pathMatch: 'full',
      },
      {
        path: 'inicio',
        loadComponent: () => import('./features/home/pages/home.page').then((m) => m.HomePage),
      },
      ...AUTH_PRIVATE_ROUTES,
      {
        path: 'dashboard',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadChildren: () =>
          import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
      },
      {
        path: 'usuarios',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadChildren: () =>
          import('./features/usuarios/usuarios.routes').then((m) => m.USUARIOS_ROUTES),
      },
      {
        path: 'laboratorios',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO', 'ALUNO'] },
        loadChildren: () =>
          import('./features/laboratorios/laboratorios.routes').then((m) => m.LABORATORIOS_ROUTES),
      },
      {
        path: 'solicitacoes-acesso',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'DOCENTE'] },
        loadChildren: () =>
          import('./features/solicitacoes-acesso/solicitacoes-acesso.routes').then(
            (m) => m.SOLICITACOES_ACESSO_ROUTES,
          ),
      },
      {
        path: 'inventario',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'TECNICO', 'DOCENTE'] },
        loadChildren: () =>
          import('./features/inventario/inventario.routes').then((m) => m.INVENTARIO_ROUTES),
      },
      {
        path: 'checklist',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'TECNICO', 'DOCENTE'] },
        loadChildren: () =>
          import('./features/checklist/checklist.routes').then((m) => m.CHECKLIST_ROUTES),
      },
      {
        path: 'chamados',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'TECNICO', 'DOCENTE', 'ALUNO'] },
        loadChildren: () =>
          import('./features/chamados/chamados.routes').then((m) => m.CHAMADOS_ROUTES),
      },
      {
        path: 'ordens-servico',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR', 'TECNICO'] },
        loadChildren: () =>
          import('./features/ordens-servico/ordens-servico.routes').then(
            (m) => m.ORDENS_SERVICO_ROUTES,
          ),
      },
      {
        path: 'auditoria',
        canActivate: [roleGuard],
        data: { roles: ['ADMINISTRADOR'] },
        loadChildren: () =>
          import('./features/auditoria/auditoria.routes').then((m) => m.AUDITORIA_ROUTES),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '/inicio',
  },
];
