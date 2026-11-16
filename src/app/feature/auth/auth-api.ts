import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RequestAuth {
  email: string;
  password: string;
}

export interface ResponseAuth {
  id: string;
  email: string;
}

@Service()
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly origem = environment.origemApi;

  cadastrar(email: string, senha: string): Observable<ResponseAuth> {
    return this.http.post<ResponseAuth>(`${this.origem}/api/users`, { email, password: senha });
  }

  entrar(email: string, senha: string): Observable<void> {
    return this.http.post<void>(`${this.origem}/api/sessions`, { email, password: senha });
  }

  sair(): Observable<void> {
    return this.http.delete<void>(`${this.origem}/api/sessions`);
  }
}
