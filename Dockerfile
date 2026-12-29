FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm test && npm run build

# The server itself only needs Node and ws. Everything else is already in dist.
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules/ws node_modules/ws
COPY --from=build /app/dist dist
COPY --from=build /app/shared shared
COPY --from=build /app/server server
USER node
EXPOSE 8080
CMD ["node", "server/index.ts"]
