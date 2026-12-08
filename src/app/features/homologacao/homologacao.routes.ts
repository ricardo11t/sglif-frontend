import { Routes } from '@angular/router';

export const HOMOLOGACAO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/homologacao.page').then((m) => m.HomologacaoPage),
  },
];
