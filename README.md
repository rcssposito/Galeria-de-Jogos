# Estante PlayStation — Galeria de Jogos

Uma estante pessoal de jogos PlayStation para responder **“o que vou jogar hoje?”**, com coleção de capas em destaque, sorteador em dois modos e integração opcional com a PlayStation Network (`psn-api`).

## Funcionalidades

- **Coleção visual de capas** em tema claro com detalhes em lilás.
- **Cadastro manual rápido** com busca automática de capa ou URL personalizada, múltiplas plataformas (`PS5`, `PS4`, `PS3`, `PS Vita`, etc.), formato (`Digital`, `Mídia física`, `PS Plus`), nota e anotações.
- **Agrupamento de edições**: vincule versões PS4 e PS5 na mesma ficha para que o jogo conte apenas uma vez no sorteio.
- **Controle manual de Zerado**: você decide quando um jogo foi zerado — mesmo que tenha aberto por alguns minutos na PSN.
- **Sorteador em 2 modos**:
  - **Quero começar algo novo**: sorteia apenas entre jogos pendentes, disponíveis e nunca iniciados.
  - **Sortear desta seleção**: sorteia dentro dos filtros ativos no momento (ex: pendentes de PS5, ou zerados para replay).
- **Sincronização PSN (`psn-api`)**: importa biblioteca adquirida (`getPurchasedGames`) e histórico de jogos iniciados (`getUserPlayedGames`) sem sobrescrever suas notas, anotações, status de zerado ou capas personalizadas.

## Rodando localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. (Opcional) Crie `.env.local` a partir do `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
4. Acesse `http://localhost:3000`.

Sem `BLOB_READ_WRITE_TOKEN`, a estante é salva automaticamente em `data/library.json`. Sem `ADMIN_PASSWORD`, a edição local fica liberada sem senha.

## Variáveis de ambiente

| Variável | Obrigatória? | Para que serve |
| --- | --- | --- |
| `PSN_NPSSO` | Para sync PSN | Cookie `npsso` obtido logado em `https://ca.account.sony.com/api/v1/ssocookie` |
| `ADMIN_PASSWORD` | Recomendada na Vercel | Protege criação, edição, exclusão e sync PSN com login simples |
| `SESSION_SECRET` | Opcional | Segredo HMAC para assinar o cookie de sessão |
| `BLOB_READ_WRITE_TOKEN` | Produção na Vercel | Ativa persistência no Vercel Blob (`estante-ps/library.json`) |
| `RAWG_API_KEY` | Opcional | Busca capas na API da RAWG (sem ela, usa catálogo Steam Store como fallback) |

## Deploy na Vercel

1. Suba o repositório para o GitHub e importe na Vercel.
2. No painel do projeto na Vercel, adicione um **Vercel Blob Store** (isso cria `BLOB_READ_WRITE_TOKEN`).
3. Configure `ADMIN_PASSWORD` (e `PSN_NPSSO` quando quiser sincronizar sua conta).
4. Faça o deploy!
