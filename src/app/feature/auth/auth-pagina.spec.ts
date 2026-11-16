import { RESUMO_VAZIO, botao, formularioDoBotao, iniciar, preencher, preencherMes, texto } from '../../testes/apoio';

describe('AuthPagina', () => {
  describe('criar conta', () => {
    it('abre a listagem vazia', async () => {
      const { harness, http } = await iniciar('/entrar');
      expect(document.querySelectorAll('form')).toHaveLength(1);
      botao(document.body, 'Criar conta').click();
      await harness.fixture.whenStable();
      expect(document.querySelectorAll('form')).toHaveLength(1);

      const formulario = formularioDoBotao(document.body, 'Criar conta');
      preencher(formulario.querySelectorAll('input')[0] as HTMLInputElement, 'ana@example.com');
      preencher(formulario.querySelectorAll('input')[1] as HTMLInputElement, 'senha1234');
      botao(formulario, 'Criar conta').click();

      const criada = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/users'));
      expect(criada.request.body).toEqual({ email: 'ana@example.com', password: 'senha1234' });
      criada.flush({ id: '8d0b7b0e-6c1a-4c3e-9f0a-1b2c3d4e5f60', email: 'ana@example.com' }, { status: 201, statusText: 'Created' });
      await harness.fixture.whenStable();
      preencherMes(http);
      await harness.fixture.whenStable();

      expect(texto()).toContain('Nenhum lançamento neste período.');
      expect(texto()).toContain('Lançamentos');
    });
  });

  describe('entrar', () => {
    it('mostra o dashboard quando a senha está certa', async () => {
      const { harness, http } = await iniciar('/entrar');
      expect(document.querySelectorAll('h1').length).toBe(1);
      expect(texto()).toContain('Entrar');
      const formulario = formularioDoBotao(document.body, 'Entrar');
      preencher(formulario.querySelectorAll('input')[0] as HTMLInputElement, 'ana@example.com');
      preencher(formulario.querySelectorAll('input')[1] as HTMLInputElement, 'senha1234');
      botao(formulario, 'Entrar').click();

      const sessao = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/sessions'));
      sessao.flush(null, { status: 200, statusText: 'OK' });
      await harness.fixture.whenStable();
      const resumo = http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/summary'));
      resumo.flush(RESUMO_VAZIO);
      http.expectOne((requisicao) => requisicao.method === 'GET' && requisicao.url.includes('/api/transactions')).flush({
        content: [],
        page: 0,
        size: 20,
        totalElements: 0,
      });
      await harness.fixture.whenStable();

      expect(texto()).toContain('Dashboard');
      expect(texto()).toContain('Saldo R$ 0,00');
      expect(texto()).toContain('Sair');
      expect(texto()).not.toContain('Credenciais inválidas');
      expect(texto()).not.toContain('Nenhum lançamento neste período.');
    });

    it('permanece no login e mostra credenciais inválidas', async () => {
      const { harness, http } = await iniciar('/entrar');
      const formulario = formularioDoBotao(document.body, 'Entrar');
      preencher(formulario.querySelectorAll('input')[0] as HTMLInputElement, 'ana@example.com');
      preencher(formulario.querySelectorAll('input')[1] as HTMLInputElement, 'errada123');
      botao(formulario, 'Entrar').click();

      const sessao = http.expectOne((requisicao) => requisicao.method === 'POST' && requisicao.url.endsWith('/api/sessions'));
      sessao.flush({ title: 'Credenciais inválidas' }, { status: 401, statusText: 'Unauthorized' });
      await harness.fixture.whenStable();

      expect(texto()).toContain('Credenciais inválidas');
      expect(texto()).toContain('Entrar');
      expect(texto()).not.toContain('Nenhum lançamento neste período.');
    });
  });
});
