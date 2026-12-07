# API Back-End - Gestão de Operações de Cozinha (SENAI SC)

Sistema back-end desenvolvido em Node.js, Express e PostgreSQL para controle de acesso de usuários e gerenciamento das rotinas internas de equipes de cozinha.

## Pré-requisitos
- Node.js v18 ou superior
- Banco de dados PostgreSQL v14 ou superior
- Conta em provedor de hospedagem em nuvem (Render)

## Variáveis de ambiente
Crie um arquivo `.env` na raiz do projeto (baseado no `.env.example`) definindo as seguintes variáveis sem versioná-las:

| Variável | Descrição | Exemplo / Formato |
| :--- | :--- | :--- |
| `PORT` | Porta HTTP de execução do servidor | `3000` |
| `NODE_ENV` | Contexto de execução (`development` ou `production`) | `production` |
| `DATABASE_URL` | String de conexão com o banco PostgreSQL | `postgres://usuario:senha@host:5432/banco` |
| `JWT_SECRET` | Chave secreta para assinatura e validação de tokens JWT | `chave_secreta_configurada_no_ambiente` |

## Como executar
1. Instale as dependências do projeto:
   ```bash
   npm install
   ```
2. Configure o arquivo `.env` com os dados do ambiente local.
3. Inicie o servidor em modo de desenvolvimento:
   ```bash
   npm run dev
   ```

## Como implantar
1. Suba o código-fonte para um repositório Git garantindo que `.env` e `node_modules` estejam ignorados no `.gitignore`.
2. Crie um novo **Web Service** na plataforma Render conectado ao repositório.
3. Configure o comando de build como `npm install` e o comando de inicialização como `npm start`.
4. Cadastre as variáveis de ambiente (`NODE_ENV=production`, `DATABASE_URL` e `JWT_SECRET`) diretamente no painel seguro da plataforma.
5. Realize o deploy e valide a disponibilidade pelo endpoint `GET /health`.

## Medidas de segurança aplicadas
- **Proteção de segredos:** Uso de `dotenv` e `.gitignore` para impedir que senhas, tokens e strings de conexão sejam versionados no código-fonte.
- **Separação de ambientes:** Parametrização via `NODE_ENV` ajustando automaticamente políticas de SSL do banco e nível de detalhamento de logs.
- **Autenticação e controle de acesso:** Senhas armazenadas com hash criptográfico (`bcryptjs`) e rotas operacionais (`/rotinas`) protegidas por token `JWT`.
- **Tratamento seguro de erros:** Middleware centralizado que retorna mensagens genéricas (`HTTP 500`) e omite *stack traces*, queries SQL ou credenciais nas respostas HTTP e nos logs de produção.

## Contatos/versão
- **Versão:** 1.0.0
- **Curso:** Técnico em Informática para Internet — UC: Projeto de Back-End (SENAI Santa Catarina)
- **Docente:** Oscar Yair Ortegón Romero
- **Estudante:** [YURI RODRIGUES CORREA]
