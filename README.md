# Agenda Jardinagem

Aplicação web de agenda de clientes e relatório financeiro para jardinagem, feita com Vite, React, Tailwind CSS v4 e Supabase.

## 1. Requisitos
- Node.js 20.19+ (ou versão LTS atual)
- Conta Supabase
- Editor de código (VS Code recomendado)

## 2. Criar o banco no Supabase
1. Crie um projeto em https://supabase.com.
2. No painel do projeto, abra **SQL Editor > New query**.
3. Copie todo o conteúdo de `supabase/schema.sql`, cole no editor e clique em **Run**.
4. Em **Project Settings > API**, copie a **Project URL** e a chave **anon / publishable** (nunca use `service_role` no navegador).

> Segurança: o SQL incluído cria políticas abertas para o papel `anon`, pois você pediu o app sem login. Isso significa que qualquer pessoa que obtenha a URL do projeto e a chave pública pode ler, alterar e excluir os registros. A chave anon é pública por natureza; RLS com política aberta não torna os dados privados. Não use esse modo com dados pessoais/financeiros reais nem publique o app assim. Para privacidade real, será necessário autenticação ou uma API/Edge Function com autorização.

## 3. Configurar o projeto
Na pasta do projeto, crie um arquivo chamado `.env` (na mesma pasta de `package.json`) e coloque:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_ANON_PUBLICA
```

Substitua pelos dados reais do seu projeto Supabase. Não coloque a chave `service_role` no `.env` do frontend.

## 4. Instalar e executar
Abra o terminal dentro da pasta do projeto e rode:

```bash
npm install
npm run dev
```

O Vite mostrará um endereço local, normalmente `http://localhost:5173`.

## 5. Gerar versão de produção
```bash
npm run build
npm run preview
```
A pasta pronta para hospedagem será `dist/`.

## 6. Instalar no celular
- Publique o site em um endereço HTTPS (por exemplo, Vercel ou Netlify).
- Android/Chrome: abra o site e use **Instalar aplicativo** (ou o menu do navegador).
- iPhone/Safari: toque em **Compartilhar > Adicionar à Tela de Início**.
- O botão de instalação aparece quando o navegador oferece o recurso; no iPhone ele mostra a orientação correspondente.

## 7. Funcionalidades
- Calendário mensal com marcação de dias que possuem atendimento.
- Clientes do dia, busca, cadastro, edição e exclusão.
- Status de pagamento e atalho para WhatsApp.
- Relatório por período, faturamento recebido/pendente, gráfico, serviços, clientes e localizações.
- Layout responsivo e PWA instalável.

## Identidade visual
- Nome do aplicativo: **Agenda Jardinagem**.
- Logo fornecida aplicada no cabeçalho, favicon e ícone do aplicativo instalável.

## Observações
- Sem Supabase configurado, a aplicação inicia em modo de demonstração com dados fictícios em memória.
- Para o WhatsApp, informe o telefone com DDD. A mensagem abre pré-preenchida e você confirma o envio no WhatsApp.
- O relatório soma o valor dos atendimentos no período; o ticket médio é faturamento total dividido pelo número de atendimentos.


## Corrigir cache antigo do navegador (se a tela não carregar)
1. Pare o servidor com `Ctrl + C`.
2. No Chrome, abra `http://localhost:5173`.
3. Pressione `F12` > **Application** > **Service Workers**.
4. Clique em **Unregister** se houver um Service Worker registrado para localhost.
5. Em **Storage**, clique em **Clear site data**.
6. Feche a aba, inicie novamente com `npm run dev` e abra `http://localhost:5173`.

A versão atual registra o Service Worker somente em produção; durante `npm run dev`, ele é removido para não interferir no Vite.
