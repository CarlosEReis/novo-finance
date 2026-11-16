import { Component, input, output, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { ButtonDirective, ButtonLabel } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { PasswordDirective } from 'primeng/password';

@Component({
  selector: 'app-form-login',
  imports: [FormField, InputText, PasswordDirective, ButtonDirective, ButtonLabel, Message],
  templateUrl: './form-login.html',
})
export class FormLogin {
  readonly erro = input('');
  readonly enviado = output<{ email: string; senha: string }>();

  protected readonly modelo = signal({ email: '', senha: '' });
  protected readonly campos = form(this.modelo);

  protected enviar(evento: Event): void {
    evento.preventDefault();
    this.enviado.emit(this.modelo());
  }
}
