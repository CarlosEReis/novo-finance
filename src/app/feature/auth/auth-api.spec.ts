import { TestBed } from '@angular/core/testing';
import { AuthApi, CLIENTE_AUTH0, ClienteAuth0Remoto, type SessaoAuth0 } from './auth-api';

class SessaoFalsa implements SessaoAuth0 {
  destinoLogin: string | null = null;
  retornoSaida: string | null = null;
  autenticada = false;
  tokenSilencioso = 'jwt-acesso';
  chamouRetorno = false;
  destinoRetorno = '/dashboard';

  loginWithRedirect(opcoes: { appState: { returnTo: string } }): Promise<void> {
    this.destinoLogin = opcoes.appState.returnTo;
    return Promise.resolve();
  }

  logout(opcoes: { logoutParams: { returnTo: string } }): Promise<void> {
    this.retornoSaida = opcoes.logoutParams.returnTo;
    return Promise.resolve();
  }

  isAuthenticated(): Promise<boolean> {
    return Promise.resolve(this.autenticada);
  }

  getTokenSilently(): Promise<string> {
    return Promise.resolve(this.tokenSilencioso);
  }

  getIdTokenClaims(): Promise<{ __raw?: string } | undefined> {
    return Promise.resolve(this.autenticada ? { __raw: 'id-token' } : undefined);
  }

  handleRedirectCallback(): Promise<{ appState?: { returnTo?: string } }> {
    this.chamouRetorno = true;
    return Promise.resolve({ appState: { returnTo: this.destinoRetorno } });
  }
}

describe('AuthApi', () => {
  let sessao: SessaoFalsa;

  beforeEach(() => {
    sessao = new SessaoFalsa();
    TestBed.configureTestingModule({
      providers: [{ provide: CLIENTE_AUTH0, useValue: new ClienteAuth0Remoto(sessao) }],
    });
    window.history.replaceState({}, '', '/');
  });

  it('envia o login para o dashboard', async () => {
    await TestBed.inject(AuthApi).entrar();

    expect(sessao.destinoLogin).toBe('/dashboard');
  });

  it('devolve o token só quando a sessão existe', async () => {
    const api = TestBed.inject(AuthApi);

    await api.preparar();
    expect(api.tokenAtual()).toBeNull();

    sessao.autenticada = true;
    await api.preparar();
    expect(api.tokenAtual()).toBe('jwt-acesso');
    expect(api.tokenIdAtual()).toBe('id-token');
  });

  it('ignora a volta quando a URL não traz o código', async () => {
    expect(await TestBed.inject(AuthApi).tratarRetorno()).toBeNull();
    expect(sessao.chamouRetorno).toBe(false);
  });

  it('lê o destino gravado na volta do Auth0', async () => {
    window.history.replaceState({}, '', '/?code=abc&state=xyz');
    sessao.destinoRetorno = '/dashboard';

    expect(await TestBed.inject(AuthApi).tratarRetorno()).toBe('/dashboard');
    expect(sessao.chamouRetorno).toBe(true);
  });

  it('encerra no Auth0 e volta para entrar', async () => {
    window.history.replaceState({}, '', '/dashboard');

    await TestBed.inject(AuthApi).sair();

    expect(sessao.retornoSaida).toBe(`${window.location.origin}/entrar`);
  });
});
