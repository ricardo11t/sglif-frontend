import { Routes } from '@angular/router';

export const ORDENS_SERVICO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/ordens-servico-list.page').then((m) => m.OrdensServicoListPage),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./pages/ordem-servico-detalhe.page').then((m) => m.OrdemServicoDetalhePage),
  },
];
