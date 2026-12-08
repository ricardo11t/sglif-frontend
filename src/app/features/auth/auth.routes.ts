import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';
import { guestGuard } from '../../core/guards/guest.guard';

export const AUTH_PUBLIC_ROUTES: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'primeiro-acesso',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/primeiro-acesso.page').then((m) => m.PrimeiroAcessoPage),
  },
  {
    path: 'acesso-negado',
    loadComponent: () => import('./pages/acesso-negado.page').then((m) => m.AcessoNegadoPage),
  },
];

export const AUTH_PRIVATE_ROUTES: Routes = [
  {
    path: 'alterar-senha',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/alterar-senha.page').then((m) => m.AlterarSenhaPage),
  },
];
