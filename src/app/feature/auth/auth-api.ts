import { InjectionToken, Service, inject } from '@angular/core';
import { Auth0Client } from '@auth0/auth0-spa-js';
import { environment } from '../../../environments/environment';

export interface SessaoAuth0 {
  loginWithRedirect(opcoes: { appState: { returnTo: string } }): Promise<void>;
  logout(opcoes: { logoutParams: { returnTo: string } }): Promise<void>;
  isAuthenticated(): Promise<boolean>;
  getTokenSilently(): Promise<string>;
  getIdTokenClaims(): Promise<{ __raw?: string } | undefined>;
  handleRedirectCallback(): Promise<{ appState?: { returnTo?: string } }>;
}

export interface ClienteAuth0 {
  entrar(destino: string): Promise<void>;
  sair(): Promise<void>;
  autenticado(): Promise<boolean>;
  preparar(): Promise<void>;
  tokenAtual(): string | null;
  tokenIdAtual(): string | null;
  tratarRetorno(): Promise<string | null>;
}

export class ClienteAuth0Remoto implements ClienteAuth0 {
  private acesso: string | null = null;
  private identidade: string | null = null;

  constructor(private readonly sessao: SessaoAuth0) {}

  entrar(destino: string): Promise<void> {
    return this.sessao.loginWithRedirect({ appState: { returnTo: destino } });
  }

  async sair(): Promise<void> {
    this.acesso = null;
    this.identidade = null;
    const retorno = `${window.location.origin}/entrar`;
    await this.sessao.logout({ logoutParams: { returnTo: retorno } });
  }

  autenticado(): Promise<boolean> {
    return this.sessao.isAuthenticated();
  }

  async preparar(): Promise<void> {
    if (!(await this.sessao.isAuthenticated())) {
      this.acesso = null;
      this.identidade = null;
      return;
    }
    this.acesso = await this.sessao.getTokenSilently();
    const id = await this.sessao.getIdTokenClaims();
    this.identidade = id?.__raw ?? null;
  }

  tokenAtual(): string | null {
    return this.acesso;
  }

  tokenIdAtual(): string | null {
    return this.identidade;
  }

  async tratarRetorno(): Promise<string | null> {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('code') || !params.has('state')) {
      return null;
    }
    const resultado = await this.sessao.handleRedirectCallback();
    return resultado.appState?.returnTo ?? '/dashboard';
  }
}

export const CLIENTE_AUTH0 = new InjectionToken<ClienteAuth0>('CLIENTE_AUTH0', {
  factory: () =>
    new ClienteAuth0Remoto(
      new Auth0Client({
        domain: environment.auth0.dominio,
        clientId: environment.auth0.clienteId,
        cacheLocation: 'localstorage',
        useRefreshTokens: true,
        authorizationParams: {
          audience: environment.auth0.audiencia,
          redirect_uri: window.location.origin,
          scope: 'openid profile email',
        },
      }) as SessaoAuth0,
    ),
});

@Service()
export class AuthApi {
  private readonly cliente = inject(CLIENTE_AUTH0);

  entrar(): Promise<void> {
    return this.cliente.entrar('/dashboard');
  }

  sair(): Promise<void> {
    return this.cliente.sair();
  }

  autenticado(): Promise<boolean> {
    return this.cliente.autenticado();
  }

  preparar(): Promise<void> {
    return this.cliente.preparar();
  }

  tokenAtual(): string | null {
    return this.cliente.tokenAtual();
  }

  tokenIdAtual(): string | null {
    return this.cliente.tokenIdAtual();
  }

  tratarRetorno(): Promise<string | null> {
    return this.cliente.tratarRetorno();
  }
}
