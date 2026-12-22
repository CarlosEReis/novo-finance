import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { AuthApi } from '../feature/auth/auth-api';

export const credenciais: HttpInterceptorFn = (requisicao, proxima) => {
  if (!requisicao.url.startsWith(environment.origemApi)) {
    return proxima(requisicao);
  }
  const auth = inject(AuthApi);
  const token = auth.tokenAtual();
  if (!token) {
    return proxima(requisicao);
  }
  const cabecalhos: Record<string, string> = { Authorization: `Bearer ${token}` };
  const identidade = auth.tokenIdAtual();
  if (identidade) {
    cabecalhos['X-Id-Token'] = identidade;
  }
  return proxima(requisicao.clone({ setHeaders: cabecalhos }));
};
