import { Routes } from '@angular/router';

export const CHAMADOS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/chamados-list.page').then((m) => m.ChamadosListPage),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./pages/chamado-detalhe.page').then((m) => m.ChamadoDetalhePage),
  },
];
