import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Moon } from '@primeicons/angular/moon';
import { SignOut } from '@primeicons/angular/sign-out';
import { Sun } from '@primeicons/angular/sun';
import { ButtonDirective, ButtonIcon, ButtonLabel } from 'primeng/button';
import { alternarTema, temaEscuro } from '../core/tema';
import { AuthApi } from '../feature/auth/auth-api';

@Component({
  selector: 'app-cabecalho',
  imports: [ButtonDirective, ButtonIcon, ButtonLabel, Moon, Sun, SignOut],
  templateUrl: './cabecalho.html',
})
export class Cabecalho {
  private readonly api = inject(AuthApi);
  private readonly roteador = inject(Router);

  protected readonly escuro = signal(temaEscuro());

  protected alternar(): void {
    this.escuro.set(alternarTema());
  }

  protected sair(): void {
    this.api.sair().subscribe({
      next: () => void this.roteador.navigateByUrl('/entrar'),
      error: () => void this.roteador.navigateByUrl('/entrar'),
    });
  }
}
