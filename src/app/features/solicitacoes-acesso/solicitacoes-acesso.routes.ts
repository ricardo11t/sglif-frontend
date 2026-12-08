import { Routes } from '@angular/router';

export const SOLICITACOES_ACESSO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/solicitacoes-acesso-list.page').then((m) => m.SolicitacoesAcessoListPage),
  },
];
