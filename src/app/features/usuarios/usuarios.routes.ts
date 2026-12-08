import { Routes } from '@angular/router';

export const USUARIOS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/usuarios-list.page').then((m) => m.UsuariosListPage),
  },
  {
    path: 'importacao',
    loadComponent: () => import('./pages/usuarios-import.page').then((m) => m.UsuariosImportPage),
  },
];
