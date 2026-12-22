import { Component, inject, signal } from '@angular/core';
import { ButtonDirective, ButtonLabel } from 'primeng/button';
import { Message } from 'primeng/message';
import { AuthApi } from './auth-api';

@Component({
  selector: 'app-auth-pagina',
  imports: [ButtonDirective, ButtonLabel, Message],
  templateUrl: './auth-pagina.html',
})
export class AuthPagina {
  private readonly api = inject(AuthApi);

  protected readonly erro = signal('');

  protected entrar(evento: Event): void {
    evento.preventDefault();
    this.erro.set('');
    void this.api.entrar().catch(() => this.erro.set('Não foi possível abrir o Auth0'));
  }
}
