const CLASSE = 'app-dark';
const CHAVE = 'tema';

export function temaEscuro(): boolean {
  return document.documentElement.classList.contains(CLASSE);
}

export function aplicarTema(escuro: boolean): void {
  document.documentElement.classList.toggle(CLASSE, escuro);
  localStorage.setItem(CHAVE, escuro ? 'escuro' : 'claro');
}

export function alternarTema(): boolean {
  const escuro = !temaEscuro();
  aplicarTema(escuro);
  return escuro;
}

export function restaurarTema(): void {
  aplicarTema(localStorage.getItem(CHAVE) === 'escuro');
}
