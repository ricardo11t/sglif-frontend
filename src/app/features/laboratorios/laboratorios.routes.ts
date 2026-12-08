import { Routes } from '@angular/router';
import { roleGuard } from '../../core/guards/role.guard';

export const LABORATORIOS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/laboratorios-list.page').then((m) => m.LaboratoriosListPage),
  },
  {
    path: ':id/vinculos',
    canActivate: [roleGuard],
    data: { roles: ['ADMINISTRADOR', 'DOCENTE', 'TECNICO'] },
    loadComponent: () =>
      import('./pages/laboratorio-vinculos.page').then((m) => m.LaboratorioVinculosPage),
  },
];
