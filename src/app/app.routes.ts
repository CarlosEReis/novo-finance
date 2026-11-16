import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'entrar',
    loadComponent: () => import('./feature/auth/auth-pagina').then((modulo) => modulo.AuthPagina),
  },
  {
    path: '',
    loadComponent: () => import('./layout/layout-principal').then((modulo) => modulo.LayoutPrincipal),
    children: [
      {
        path: '',
        loadComponent: () => import('./feature/lancamentos/lancamentos-pagina').then((modulo) => modulo.LancamentosPagina),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./feature/dashboard/dashboard-pagina').then((modulo) => modulo.DashboardPagina),
      },
    ],
  },
];
