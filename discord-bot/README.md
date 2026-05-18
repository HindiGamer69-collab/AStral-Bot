# /result Discord Bot

Standalone Discord bot implementing the `/result` slash command.

## Setup

```bash
npm install
cp .env.example .env
# fill in DISCORD_BOT_TOKEN and DISCORD_APPLICATION_ID
# (optional) set DISCORD_GUILD_ID for instant per-guild registration
```

## Register the slash command

```bash
npm run register
```

- With `DISCORD_GUILD_ID`: registers instantly to that guild (best for dev).
- Without it: registers globally (can take up to 1 hour to appear).

## Run the bot

```bash
npm start
```

Invite the bot to your server with the `applications.commands` and `bot` scopes.

## Hosting

This is a long-running Node.js process and must be hosted somewhere that keeps
a websocket open (Railway, Fly.io, Render, a VPS, etc.). It cannot run on
serverless/edge platforms.
