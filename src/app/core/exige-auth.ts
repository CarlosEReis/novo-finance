import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthApi } from '../feature/auth/auth-api';

export const exigeAuth: CanActivateFn = async () => {
  const auth = inject(AuthApi);
  const roteador = inject(Router);
  if (!(await auth.autenticado())) {
    return roteador.createUrlTree(['/entrar']);
  }
  await auth.preparar();
  return true;
};
