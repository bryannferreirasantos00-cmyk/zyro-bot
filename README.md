# ZYRO BOT

Bot para Discord com comandos básicos, criação de canais e sistema de tickets.

## Requisitos
- Node.js 18.17.1 ou superior
- Uma aplicação/bot criado no Discord Developer Portal
- O bot convidado ao seu servidor com permissões para ver canais, enviar mensagens, usar comandos e gerenciar canais

## Configuração
1. Faça uma cópia de `.env.example` com o nome `.env`.
2. Preencha `DISCORD_TOKEN`, `CLIENT_ID` e `GUILD_ID`.
3. Opcional: preencha `SUPPORT_ROLE_ID` com o ID do cargo de suporte.
4. No terminal, execute `npm install` e depois `npm start`.

**Nunca envie o arquivo `.env` ou o token do bot para o GitHub.** O token é uma senha. Se ele vazar, regenere-o no Discord Developer Portal.

## Comandos
- `/ping`
- `/ajuda`
- `/criar-canal` — requer permissão Gerenciar canais.
- `/ticket-painel` — requer permissão Gerenciar canais; publica o botão de abertura de tickets.

## Tickets
O botão cria um canal privado para a pessoa que abriu e, se configurado, para o cargo de suporte. O botão de fechar pode ser usado pelo dono do ticket, por quem tem Gerenciar canais ou pelo cargo de suporte configurado.

## Observação
Este é um projeto inicial. Configure as permissões e teste em um servidor privado antes de usar em uma comunidade real.
