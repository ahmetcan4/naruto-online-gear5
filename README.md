# Gear5 — Shinobi Requiem

An original browser-based ninja MMORPG built with Express, SQLite, and vanilla JavaScript.

## Run

```bash
npm install
npm start
```

The game is available at `http://localhost:3000`.

## Features

- Persistent registration and login
- SQLite account and progression storage
- 12 original shinobi characters
- Five-slot formations
- Server-authoritative turn-based combat
- Story missions, arena, bosses, rewards, rankings
- Friends, guilds, inventory, shop, events, and protected admin endpoint

## Admin

The protected admin reward endpoint is restricted to the `admin` account. Create an account named `admin`, then call `/api/admin/reward` with a bearer session token.
