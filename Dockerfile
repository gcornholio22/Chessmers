# Works on any Docker host (Fly.io, Railway, Google Cloud Run, a VPS...).
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY server.js storage.js ./
COPY public ./public
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
USER node
CMD ["node", "server.js"]
