import { HttpErrorResponse } from '@angular/common/http';

export function tituloDoProblema(erro: unknown): string {
  if (erro instanceof HttpErrorResponse && ehProblema(erro.error)) {
    return erro.error.title;
  }
  return 'Não foi possível concluir.';
}

function ehProblema(valor: unknown): valor is { title: string } {
  return typeof valor === 'object' && valor !== null && 'title' in valor && typeof valor.title === 'string';
}
