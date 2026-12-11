# hukuk-mcp — Docker MCP Catalog / local image (submit = owner).
# Query path: offline SQLite corpus inside the npm package; no LLM.
FROM node:22.13-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

# Prefer published package so the image matches what users get via npx.
RUN npm install -g hukuk-mcp@0.2.0

# stdio MCP (default). HTTP: override CMD with --http 8787 and expose 8787.
USER node
ENTRYPOINT ["hukuk-mcp"]
CMD []
