import { Routes } from '@angular/router';

export const PORTAL_PUBLICO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/portal-publico.page').then((m) => m.PortalPublicoPage),
  },
];
