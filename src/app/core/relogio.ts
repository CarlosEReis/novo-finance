import { InjectionToken } from '@angular/core';

export const RELOGIO = new InjectionToken<() => Date>('RELOGIO', {
  factory: () => () => new Date(),
});

export interface Intervalo {
  from: string;
  to: string;
}

function calendarioDeSaoPaulo(agora: Date): { ano: number; mes: number; dia: number } {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(agora);
  return {
    ano: Number(partes.find((parte) => parte.type === 'year')?.value),
    mes: Number(partes.find((parte) => parte.type === 'month')?.value),
    dia: Number(partes.find((parte) => parte.type === 'day')?.value),
  };
}

function iso(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

export function limitesDoMes(agora: Date): Intervalo {
  const { ano, mes } = calendarioDeSaoPaulo(agora);
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return { from: iso(ano, mes, 1), to: iso(ano, mes, ultimoDia) };
}

export function limitesDaSemana(agora: Date): Intervalo {
  const { ano, mes, dia } = calendarioDeSaoPaulo(agora);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  const distanciaSegunda = (data.getUTCDay() + 6) % 7;
  const inicio = new Date(Date.UTC(ano, mes - 1, dia - distanciaSegunda));
  const fim = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), inicio.getUTCDate() + 6));
  return {
    from: iso(inicio.getUTCFullYear(), inicio.getUTCMonth() + 1, inicio.getUTCDate()),
    to: iso(fim.getUTCFullYear(), fim.getUTCMonth() + 1, fim.getUTCDate()),
  };
}

export function limitesDoAno(agora: Date): Intervalo {
  const { ano } = calendarioDeSaoPaulo(agora);
  return { from: iso(ano, 1, 1), to: iso(ano, 12, 31) };
}
