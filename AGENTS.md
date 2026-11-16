# AGENTS.md (finance-ui)

Você é especialista em TypeScript, Angular e desenvolvimento de aplicações web escaláveis. Escreva código funcional, de fácil manutenção, performático e acessível, seguindo as boas práticas do Angular v22+ e TypeScript.

---

## Stack

Angular 22, TypeScript 6, Tailwind CSS 4, RxJS 7, Vitest (com jsdom), Prettier, npm.

---

## Comandos

- **Rodar:** `npm start`
- **Build:** `npm run build`
- **Testes:** `npm test` (Vitest via `ng test`)
- **Formatar:** `npx prettier --write .`

---

## Estrutura de Pastas, Nomenclatura e Idioma

- **Idioma estrito (Português - Brasil):** O código de domínio (pastas de feature, arquivos, classes, variáveis, métodos e descrições de testes `describe`/`it`) DEVE ser escrito em **português do Brasil** (sem acentos em nomes de arquivos/pastas). Nunca misture inglês e português no código de domínio (ex: use `auth/` e `lancamentos/` em vez de `account/` e `month/`). Os módulos base e os nomes `auth` e `form` ficam em inglês: `core/`, `shared/`, `feature/`.
- **Padrão de arquivos (Angular Style Guide v20+):** Use `kebab-case` sem sufixos redundantes de tipo (ex: `auth-pagina.ts`, `auth-pagina.html`, `lancamentos-pagina.ts`, `form-login.ts`).
- **Organização por feature:**
  - Organize o código por **feature** (`src/app/feature/<feature>/`). Nunca crie pastas globais separadas para `pages/` e `components/`.
  - A página principal conectada à rota deve usar o sufixo `-pagina` (ex: `lancamentos-pagina.ts`).
  - Componentes usados apenas dentro de uma feature ficam na própria pasta da feature (ou em `src/app/feature/<feature>/componentes/` se houver mais de 3 arquivos).
  - Páginas orquestram estado e serviços; componentes filhos devem ser preferencialmente de apresentação (`input()` / `output()`).
  - Models e o serviço HTTP de uma feature ficam na pasta dela (ex: `feature/lancamentos/lancamentos-api.ts`). O layout pode usar o serviço da feature quando a ação é dela, como sair da conta. Interceptors, guards e configuração global continuam em `core/`.
- **Layout e Esqueleto (`src/app/layout/`):**
  - Componentes estruturais persistentes (como `cabecalho.ts`, `menu-lateral.ts` e `layout-principal.ts`) ficam em `src/app/layout/`.
  - Use rotas filhas (`children`) no `app.routes.ts` para envolver as páginas autenticadas com o `LayoutPrincipal`, mantendo rotas públicas (como `feature/auth/`) fora dele.
- **Compartilhados e Núcleo:**
  - Componentes UI reutilizáveis em múltiplas features ficam em `src/app/shared/`.
  - Serviços, guards e interceptors globais ficam em `src/app/core/`.
  - Mocks, stubs e helpers compartilhados de teste ficam exclusivamente em `src/app/testes/`.

---

## TypeScript

- Use checagem de tipos estrita.
- Prefira inferência de tipos quando o tipo for óbvio.
- Evite `any`; use `unknown` quando o tipo for incerto.

---

## Angular

- Sempre use standalone components em vez de NgModules.
- NÃO declare `standalone: true` nos decorators (padrão no Angular v20+).
- NÃO declare `changeDetection: ChangeDetectionStrategy.OnPush` (padrão no Angular v22+).
- Use signals para gerenciamento de estado.
- NÃO use `@HostBinding` nem `@HostListener`. Coloque host bindings no objeto `host` do `@Component` ou `@Directive`.
- Use `NgOptimizedImage` para imagens estáticas (não funciona com imagens base64 inline).

---

## Roteamento

- Mantenha as rotas centralizadas em `src/app/app.routes.ts` usando `loadComponent` para lazy loading.
- Extraia um arquivo `<feature>.routes.ts` com `loadChildren` **apenas** quando uma feature tiver 3 ou mais sub-rotas internas.

---

## Estilo

- Estilize o layout com classes utilitárias do Tailwind CSS 4.
- Componentes de interface usam PrimeNG, tema Aura, configurado com `providePrimeNG` em `app.config.ts`. Os textos da biblioteca ficam em `core/traducao-primeng.ts`. O plugin `tailwindcss-primeui` está em `src/styles.css`, e a camada `primeng` fica entre `base` e `utilities` para o Tailwind poder sobrescrever o componente.
- Não adicione outra biblioteca de UI sem pedir antes.

---

## Acessibilidade

- DEVE passar em todas as verificações do AXE.
- DEVE seguir os mínimos do WCAG AA: gerenciamento de foco, contraste de cor e atributos ARIA.

---

## Componentes

- Mantenha componentes pequenos, com responsabilidade única.
- Use as funções `input()` e `output()` em vez de decorators.
- Use `model()` para propriedades com two-way binding `[(prop)]`, em vez de combinar `input()` com `output()`.
- Use `computed()` para estado derivado.
- Use `linkedSignal()` para estado derivado de múltiplas fontes reativas que precisam ficar sincronizadas.
- Prefira templates inline em componentes pequenos.
- Prefira Signal Forms (`@angular/forms/signals`) em formulários novos.
- Sem Signal Forms, prefira Reactive Forms a Template-driven.
- NÃO use `ngClass`; use bindings de `class`.
- NÃO use `ngStyle`; use bindings de `style`.
- NÃO importe `CommonModule`; importe só as diretivas e pipes usados no template (`AsyncPipe`, `DatePipe`...).
- Em templates/estilos externos, use caminhos relativos ao arquivo TS do componente.

---

## Gerenciamento de Estado

- Signals para estado local do componente.
- `computed()` para estado derivado.
- Transformações de estado puras e previsíveis.
- NÃO use `mutate` em signals; use `update` ou `set`.

---

## Templates

- Mantenha templates simples, sem lógica complexa.
- Use o control flow nativo (`@if`, `@for`, `@switch`) em vez de `*ngIf`, `*ngFor`, `*ngSwitch`.
- Use o pipe `async` para observables.
- Não assuma globais como `new Date()` disponíveis no template.

---

## Serviços

- Serviços com responsabilidade única.
- Prefira o decorator `@Service` a `@Injectable({providedIn: 'root'})` em novos singletons.
- Use `inject()` em vez de injeção por construtor.

---

## Integração com o Backend

- A origem da API fica em `src/environments/environment.ts` (`origemApi`). O `ng serve` de desenvolvimento troca esse arquivo por `environment.development.ts`.
- Chamadas HTTP somente em serviços, nunca direto em componentes.
- Tipos/models devem refletir os DTOs da `finance-api` (contrato OpenAPI em `/v3/api-docs`). Pedido e resposta usam o prefixo em inglês e o nome de domínio em português: `RequestLancamento`, `ResponseLancamento`.
- Erros da API vêm em RFC 7807; trate-os em um interceptor central.

---

## Testes (Vitest)

- **Regra 1:1 obrigatória:** Cada arquivo de implementação deve ter **no máximo UM** arquivo de teste correspondente com o mesmo nome base (ex: `lancamentos-pagina.ts` -> `lancamentos-pagina.spec.ts`).
- **PROIBIDO criar múltiplos arquivos `.spec.ts` por cenário** (ex: nunca crie `criar-conta.spec.ts`, `entrar.spec.ts` ou `categorias.spec.ts` separados).
- **Agrupamento interno:** Organize os diferentes cenários e fluxos da página/serviço dentro do único arquivo `.spec.ts` usando blocos `describe()` aninhados em português (ex: `describe('LancamentosPagina', () => { describe('categorias', () => { ... }); describe('novo lançamento', () => { ... }); })`).
- Todo serviço e componente novo com lógica deve ter teste.