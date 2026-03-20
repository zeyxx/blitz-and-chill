# Deploying Socket Server to Fly.io

## Prerequisites

1. Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
2. Login: `fly auth login`

## First deploy

```bash
cd apps/socket-server

# Create the app (only once)
fly launch --no-deploy

# Set secrets
fly secrets set \
  DATABASE_URL="postgresql://..." \
  BETTER_AUTH_SECRET="..." \
  CORS_ORIGIN="https://blitz-and-chill-web.vercel.app"

# Deploy
fly deploy
```

## Subsequent deploys

```bash
cd apps/socket-server
fly deploy
```

## Verification

```bash
# Health check
curl https://blitzchill-socket.fly.dev/health

# Logs
fly logs
```

## Environment variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Auth token validation secret |
| `CORS_ORIGIN` | Allowed origin for CORS |
| `PORT` | Server port (default: 3001) |
