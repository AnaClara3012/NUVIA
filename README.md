# NUVIA — TV de Aromas

Projeto acadêmico do **Projeto 01 — TV de Aromas**, desenvolvido para o SENAI.

## Sobre o produto

A **NUVIA** é uma plataforma para uma experiência de TV mais imersiva. A proposta da TV de Aromas é combinar conteúdo audiovisual com aromas, permitindo que a pessoa associe perfis olfativos a gêneros de conteúdo e controle a intensidade do aroma.

A interface apresenta o catálogo e os controles de experiência. A emissão física de aromas depende de um difusor compatível conectado; este projeto não presume que exista um dispositivo conectado.

## Objetivo da plataforma

Permitir que cada usuário crie e gerencie seus próprios perfis de aroma, escolha um aroma do catálogo, associe um gênero de conteúdo e ajuste sua intensidade. O catálogo de aromas pode ser mantido por uma conta provisionada como administradora. Autenticação, dados e permissões são gerenciados pelo Supabase, com políticas de segurança em nível de linha (RLS).

## Equipe

Preencher com os nomes confirmados pela equipe — nenhum integrante foi informado neste repositório:

- Integrante 1: **[PREENCHER NOME]**
- Integrante 2: **[PREENCHER NOME]**
- Integrante 3: **[PREENCHER NOME]**
- Integrante 4: **[PREENCHER NOME]**
- Turma/curso: **[PREENCHER]**
- Docente/orientador(a): **[PREENCHER, SE APLICÁVEL]**

## Tecnologias

- React
- Vite
- React Router DOM
- Supabase (`@supabase/supabase-js`, Auth, Postgres e RLS)
- lucide-react para ícones
- CSS puro

## Páginas e funcionalidades

O projeto contém as seguintes seis rotas de página:

1. **Dashboard (`/`)** — visão inicial da experiência NUVIA, apresentação do produto, gêneros e controles demonstrativos. Os exemplos visuais do dashboard são identificados como exemplos e não representam estado real do dispositivo.
2. **Perfis de Aroma (`/perfis-de-aroma`)** — seleciona um aroma existente no catálogo, escolhe um gênero e intensidade de 0 a 100%, e permite criar, listar, editar e excluir perfis vinculados ao usuário autenticado. A RLS deve limitar os dados ao proprietário.
3. **Login (`/login`)** — autentica com e-mail e senha via Supabase Auth e mantém a sessão.
4. **Cadastro (`/cadastro`)** — cria usuário no Supabase Auth com nome completo e modelo da TV opcional em metadados; não armazena senhas em tabelas da aplicação.
5. **Redefinição de senha (`/recuperar-senha`)** — solicita e-mail de recuperação e, ao abrir um link válido, permite definir uma nova senha.
6. **Administrador (`/admin`)** — verifica a sessão e a associação à lista administrativa antes de listar, cadastrar, editar ou excluir aromas. A permissão não pode ser concedida pelo frontend.

> A contagem é seis páginas porque, além das cinco áreas principais, o projeto também mantém uma página separada de redefinição de senha.

## Estrutura do projeto

```text
NUVIA/
├── public/                         # Logos e ícones da marca
├── src/
│   ├── components/                 # Layout reutilizável de autenticação
│   ├── contexts/                   # Contexto de autenticação Supabase
│   ├── lib/                        # Cliente Supabase e operações de perfis
│   ├── pages/
│   │   ├── AdminPage.jsx           # Catálogo administrativo
│   │   ├── CadastroPage.jsx        # Cadastro de usuário
│   │   ├── LoginPage.jsx           # Login
│   │   ├── PasswordRecoveryPage.jsx # Recuperação e atualização de senha
│   │   └── PerfisDeAromaPage.jsx   # CRUD dos perfis do usuário
│   ├── assets/                     # Assets locais do projeto
│   ├── App.jsx                     # Rotas e dashboard
│   ├── App.css                     # Estilos do dashboard
│   ├── index.css                   # Tokens visuais e estilos globais
│   └── main.jsx                    # Entrada React
├── supabase/
│   ├── diagnostics/                # Consultas de diagnóstico somente leitura
│   └── migrations/                 # Migrações SQL versionadas
├── .env.example                    # Nomes das variáveis; sem valores secretos
├── .gitignore
├── package.json
└── vite.config.js
```

## Requisitos

- Node.js 22 ou superior recomendado.
- npm.
- Projeto Supabase já criado pela equipe.
- URL do projeto e chave pública anon/publishable do Supabase.

## Instalação e execução local

1. Abra um terminal na pasta do projeto.
2. Instale as dependências:

   ```bash
   npm install
   ```

3. Configure as variáveis de ambiente conforme a próxima seção.
4. Inicie o servidor local:

   ```bash
   npm run dev
   ```

5. Abra a URL local apresentada pelo Vite no terminal. Em geral, é `http://localhost:5173`.

Comandos adicionais:

```bash
npm run build    # gera a versão de produção em dist/
npm run preview  # serve localmente a versão compilada
npm run lint     # executa Oxlint
```

## Variáveis de ambiente

O repositório não contém credenciais do Supabase. Copie `.env.example` para `.env.local` e preencha localmente, com os dados do projeto da equipe:

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Alternativamente, use `VITE_SUPABASE_PUBLISHABLE_KEY` no lugar de `VITE_SUPABASE_ANON_KEY`. O cliente lê `VITE_SUPABASE_URL` e uma dessas chaves públicas.

Obtenha os valores no painel do projeto Supabase. **Nunca coloque `service_role`, `sb_secret_*`, senhas ou tokens privados em variáveis `VITE_*`**, no código-fonte, neste README ou em commits. Variáveis `VITE_*` são incluídas no bundle do navegador. `.env.local` está ignorado pelo Git; mantenha `.env.example` sem valores.

Após alterar variáveis, reinicie o servidor Vite.

## Configuração do Supabase

As credenciais e o schema remoto não foram fornecidos no repositório. Portanto, a configuração abaixo precisa ser feita pela equipe no projeto Supabase existente:

1. Configure Auth por e-mail conforme os requisitos da equipe e confirme o provedor de envio de e-mails.
2. Em **Authentication → URL Configuration**, inclua as URLs locais e de produção usadas pela equipe, especialmente os caminhos `/login` e `/recuperar-senha`, na lista de URLs de redirecionamento permitidas.
3. Antes de executar migrações, rode `supabase/diagnostics/inspect_aroma_profiles.sql` no SQL Editor. Confira que as tabelas `public.aromas` e `public.aroma_profiles` existem e revise seus campos, chaves estrangeiras e políticas atuais.
4. Revise e execute as migrações na ordem:
   - `supabase/migrations/202611250001_admin_aromas.sql`
   - `supabase/migrations/202611250002_aroma_profiles_rls.sql`

   As migrações preservam políticas existentes e abortam em caso de tabelas/campos incompatíveis. Leia o SQL e confira o resultado no projeto antes de aplicá-las. Faça backup de acordo com o processo da equipe.
5. Crie ou confirme uma conta de teste pelo fluxo `/cadastro` e confirme o e-mail, se a confirmação estiver habilitada.
6. Para liberar `/admin`, um responsável deve inserir manualmente o `user_id` da conta autorizada em `public.nuvia_admins` pelo SQL Editor. A instrução comentada no fim da primeira migração é um modelo; substitua pelo e-mail/ID real, sem colocar credenciais no repositório. O frontend não oferece mecanismo para se promover a administrador.
7. Teste com duas contas distintas que cada uma só consiga listar e alterar seus próprios perfis. Confira também que uma conta comum não consegue escrever no catálogo de aromas.

A página de perfis usa o aroma selecionado do catálogo real. O cenário CT-05 (Lucas Ferraz, Aventura, Floresta, 60%) depende de a conta, o aroma `Floresta` e as tabelas correspondentes já existirem no Supabase; o projeto não cria esse dado de teste automaticamente.

## Administrador de teste

Não há usuário administrador de teste nem credenciais confirmadas neste repositório. Preencha somente depois que a equipe criar e autorizar a conta no Supabase:

- Nome: **[PREENCHER APÓS PROVISIONAMENTO]**
- E-mail: **[PREENCHER APÓS PROVISIONAMENTO]**
- UUID do usuário Supabase: **[PREENCHER APÓS PROVISIONAMENTO]**
- Senha: **não registrar neste arquivo**. Use o fluxo de autenticação e compartilhe credenciais de teste apenas por canal seguro, se necessário.

## Segurança e entrega

- Não há chave `service_role`, senha real ou token privado versionado neste README ou em `.env.example`.
- Nunca desative RLS para fazer a interface funcionar; corrija e valide as políticas no Supabase.
- Não conceda permissão administrativa por metadados editáveis pelo próprio usuário.
- Não faça commit de `.env.local`, credenciais de sessão ou exports com dados privados.
- Nenhuma publicação ou commit foi feito como parte desta documentação.
