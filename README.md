# DC SPORTS01 — site próprio

Site responsivo para a DC SPORTS01, preparado para hospedagem estática gratuita no Cloudflare Pages e backend no Supabase.

## O que está incluído

- Página inicial com identidade visual escura e verde neon.
- Catálogo pesquisável por modalidade, sem preços, carrinho ou checkout público.
- Botão de consulta por WhatsApp com o modelo preenchido.
- Área `/admin` com autenticação, acesso de proprietário, produtos, imagens, estoque, pedidos e configurações.
- Banco com políticas RLS. A API pública do catálogo usa uma view que não contém custo nem preço.
- Criação de pedido por função SQL com baixa de estoque transacional.
- Armazenamento de imagens dos produtos.

## Importante sobre a logo

O arquivo `assets/logo-placeholder.svg` é somente um aviso visual, não é a logo oficial. O arquivo original não estava acessível para ser incorporado nesta entrega.

Para inserir a logo original sem redesenhar ou alterar:
1. Envie a imagem original para a pasta `assets/` com o nome `dc-sports-logo.png` (ou mantenha a extensão original).
2. No `index.html`, substitua os dois caminhos `/assets/logo-placeholder.svg` pelo caminho `/assets/dc-sports-logo.png`.
3. Ajuste apenas a largura no CSS se necessário; não edite o arquivo original.

## 1. Criar o backend gratuito no Supabase

1. Entre em https://supabase.com e crie um projeto no plano Free.
2. Escolha uma senha forte para o banco e guarde-a em local seguro.
3. Abra **SQL Editor → New query**.
4. Copie todo o conteúdo de `supabase/schema.sql`, cole e execute.
5. Vá em **Project Settings → API** e copie:
   - Project URL
   - anon/public key (ou publishable key)
6. Abra `config.js` e substitua:
   - `COLE_AQUI_A_URL_DO_SUPABASE`
   - `COLE_AQUI_A_CHAVE_ANON_OU_PUBLISHABLE`
7. Não coloque a chave `service_role` no navegador. Nunca compartilhe a senha do banco.

## 2. Criar a conta de proprietário (sem cadastro público)

1. No Supabase, abra **Authentication → Providers → Email**.
2. Mantenha Email habilitado.
3. Desabilite novos cadastros públicos (**Allow new users to sign up**, ou opção equivalente).
4. Abra **Authentication → Users → Add user** e crie a conta com seu e-mail e uma senha forte.
5. Copie o UUID do usuário criado.
6. No SQL Editor, execute o comando abaixo substituindo `UUID_DO_USUARIO` pelo UUID copiado:

```sql
insert into public.user_roles (user_id, role)
values ('UUID_DO_USUARIO', 'owner')
on conflict (user_id) do update set role = 'owner';
```

Somente essa conta com papel `owner` acessa a sala administrativa. Não compartilhe a conta.

## 3. Testar antes de publicar

1. Abra o site localmente ou no endereço temporário do Cloudflare.
2. Teste a página inicial e `/catalogo`.
3. Acesse `/admin` e entre com a conta owner.
4. Cadastre um produto de teste, envie uma imagem, defina modalidade, numerações e estoque.
5. Abra o catálogo em uma janela anônima: o produto deve aparecer sem preço ou custo.
6. No admin, registre um pedido com um item e confirme que o estoque diminuiu.
7. Teste atualização de status e código de rastreamento.
8. Exclua o produto e o pedido de teste se desejar.

## 4. Publicar gratuitamente no Cloudflare Pages

1. Crie/acesse uma conta em https://dash.cloudflare.com.
2. Abra **Workers & Pages → Create → Pages → Direct Upload**.
3. Faça upload da pasta do projeto (ou de um ZIP com os arquivos na raiz).
4. Nomeie o projeto, por exemplo `dc-sports01`.
5. Clique em **Deploy**.
6. O Cloudflare fornecerá um endereço `https://NOME.pages.dev`.
7. Abra o endereço e teste `/`, `/catalogo` e `/admin`.

Este projeto é estático; a hospedagem do frontend no Cloudflare Pages pode ser usada no plano gratuito. O Supabase Free é o backend e tem limites de uso, armazenamento e inatividade que podem mudar. Nenhum serviço gratuito garante disponibilidade “para sempre”.

## Segurança e dados

- O frontend usa apenas a chave pública do Supabase.
- RLS restringe tabelas administrativas ao papel `owner`.
- A view `public_products` não expõe `cost_price` nem `sale_price`.
- A view pública de configurações não expõe campos administrativos adicionais.
- Pedidos, custos, preços e movimentos de estoque não são acessíveis anonimamente.
- Fotos de produtos são públicas para exibição; somente owner pode enviar, atualizar ou excluir.
- Não existe checkout público nem pagamento online neste catálogo.

## Arquivos principais

- `index.html` — estrutura do site.
- `styles.css` — identidade visual e responsividade.
- `app.js` — navegação, catálogo, login e painel.
- `config.js` — URL e chave pública do Supabase.
- `supabase/schema.sql` — tabelas, views, políticas RLS, storage e função de pedido.
- `assets/logo-placeholder.svg` — aviso substituível pela logo original.
