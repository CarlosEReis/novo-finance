import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

export const csrfDaApi: HttpInterceptorFn = (requisicao, proxima) => {
  if (requisicao.method === 'GET' || requisicao.method === 'HEAD' || !requisicao.url.startsWith(environment.origemApi)) {
    return proxima(requisicao);
  }
  const token = cookieCsrf();
  if (!token || requisicao.headers.has('X-XSRF-TOKEN')) {
    return proxima(requisicao);
  }
  return proxima(requisicao.clone({ headers: requisicao.headers.set('X-XSRF-TOKEN', token) }));
};

function cookieCsrf(): string | null {
  const prefixo = 'XSRF-TOKEN=';
  for (const parte of document.cookie.split(';')) {
    const cookie = parte.trim();
    if (!cookie.startsWith(prefixo)) {
      continue;
    }
    try {
      return decodeURIComponent(cookie.slice(prefixo.length));
    } catch {
      return null;
    }
  }
  return null;
}
