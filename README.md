
# Christmas Movie Club — versão web compartilhada

Este projeto é um site estático (HTML/CSS/JS)
com catálogo compartilhado via Supabase.

## O que já está incluído

- Catálogo público, com busca, filtros e ordenação.
- Cadastro público de filmes e séries sem login.
- Lista pessoal de cada visitante salva no navegador.
- Layout responsivo para celular e computador.
- SQL para criar a tabela e inserir títulos iniciais.
- Políticas de segurança para leitura e inserção públicas.

## 1. Criar o banco compartilhado

1. Crie um projeto em https://supabase.com/.
2. Abra SQL Editor no painel do projeto.
3. Cole o conteúdo de `supabase.sql` e execute.
4. Em Project Settings > API (ou Connect),
   copie a Project URL e a chave publicável/anon.

## 2. Conectar o site

1. Abra `config.js`.
2. Substitua COLE_AQUI_A_URL_DO_PROJETO pela Project URL.
3. Substitua COLE_AQUI_A_CHAVE_PUBLICAVEL pela chave publicável.
4. Nunca coloque a chave service_role no site.

## 3. Publicar na internet

Opção simples: Netlify

1. Acesse https://app.netlify.com/drop.
2. Arraste a pasta do projeto para a área indicada.
3. O Netlify gera um endereço público.
4. Compartilhe o link com as pessoas.

Também pode publicar via Vercel ou GitHub Pages.

## Importante sobre o modo sem cadastro

- Qualquer pessoa pode ler e inserir registros no catálogo.
- Visitantes não podem editar nem apagar títulos publicamente.
- Sem autenticação, não há como identificar quem enviou cada registro.
- A lista pessoal fica salva no navegador e não sincroniza entre dispositivos.
- Como a inserção é aberta, spam é possível.
- O catálogo não valida automaticamente se um título existe
  nem se está disponível em determinado streaming.

## Personalização

Edite `supabase.sql` para ajustar os títulos iniciais.
A plataforma inicial está como "A confirmar".
