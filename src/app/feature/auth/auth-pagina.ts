import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonDirective, ButtonLabel } from 'primeng/button';
import { tituloDoProblema } from '../../core/problema';
import { AuthApi } from './auth-api';
import { FormCadastro } from './componentes/form-cadastro';
import { FormLogin } from './componentes/form-login';

@Component({
  selector: 'app-auth-pagina',
  imports: [FormCadastro, FormLogin, ButtonDirective, ButtonLabel],
  templateUrl: './auth-pagina.html',
})
export class AuthPagina {
  private readonly api = inject(AuthApi);
  private readonly roteador = inject(Router);

  readonly mostrandoCadastro = signal(false);
  readonly erroCadastro = signal('');
  readonly erroEntrada = signal('');

  protected mostrarCadastro(): void {
    this.erroEntrada.set('');
    this.mostrandoCadastro.set(true);
  }

  protected mostrarLogin(): void {
    this.erroCadastro.set('');
    this.mostrandoCadastro.set(false);
  }

  protected cadastrar(credenciais: { email: string; senha: string }): void {
    this.erroCadastro.set('');
    this.api.cadastrar(credenciais.email, credenciais.senha).subscribe({
      next: () => void this.roteador.navigateByUrl('/'),
      error: (erro: unknown) => this.erroCadastro.set(tituloDoProblema(erro)),
    });
  }

  protected entrar(credenciais: { email: string; senha: string }): void {
    this.erroEntrada.set('');
    this.api.entrar(credenciais.email, credenciais.senha).subscribe({
      next: () => void this.roteador.navigateByUrl('/dashboard'),
      error: (erro: unknown) => this.erroEntrada.set(tituloDoProblema(erro)),
    });
  }
}
