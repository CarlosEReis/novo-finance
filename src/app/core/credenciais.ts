import { HttpInterceptorFn } from '@angular/common/http';

export const credenciais: HttpInterceptorFn = (requisicao, proxima) => proxima(requisicao.clone({ withCredentials: true }));
