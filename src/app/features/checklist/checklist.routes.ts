import { Routes } from '@angular/router';

export const CHECKLIST_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/checklist-execucao.page').then((m) => m.ChecklistExecucaoPage),
  },
];
