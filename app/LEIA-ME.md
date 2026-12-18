# Hankx — controle de gastos

Os dados ficam **somente** no seu Google Drive, no arquivo `Hankx-dados.json`.
O app não tem servidor nem banco de dados.

## Ligar o Google Drive (uma vez só)

1. Acesse https://console.cloud.google.com e crie um projeto (nome: Hankx).
2. Menu **APIs e serviços › Biblioteca**: procure **Google Drive API** e clique em **Ativar**.
3. **APIs e serviços › Tela de permissão OAuth**: tipo **Externo**, nome do app **Hankx**,
   seu e-mail em suporte e contato. Em **Escopos**, adicione `.../auth/drive.file`, `openid` e `email`.
   Em **Público › Publicar app** (para não expirar) ou adicione seu e-mail em **Usuários de teste**.
4. **APIs e serviços › Credenciais › Criar credenciais › ID do cliente OAuth**:
   tipo **Aplicativo da Web**.
   - **Origens JavaScript autorizadas:** `https://hankx.com.br`
   - **URIs de redirecionamento autorizados:** `https://hankx.com.br/app/`  (com a barra no final)
5. Copie o **ID do cliente** (termina em `.apps.googleusercontent.com`) e cole em `config.js`,
   no campo `googleClientId`. Publique.

Sem o ID do cliente o app abre em modo demonstração (não salva nada).

## Arquivos

- `index.html`, `styles.css`, `app.js` — o app.
- `config.js` — ID do cliente Google.
- `sw.js`, `manifest.json`, `icons/` — instalação como app e uso offline do visual.
