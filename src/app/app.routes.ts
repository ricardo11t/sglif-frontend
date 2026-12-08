import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { AUTH_PRIVATE_ROUTES, AUTH_PUBLIC_ROUTES } from './features/auth/auth.routes';

export const routes: Routes = [
  ...AUTH_PUBLIC_ROUTES,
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
          import('./features/laboratorios/laboratorios.routes').then(
            (m) => m.LABORATORIOS_ROUTES,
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
