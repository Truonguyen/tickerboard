FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_WS_URL=ws://localhost:8080
ARG VITE_HISTORY_URL=/history
ENV VITE_WS_URL=$VITE_WS_URL
ENV VITE_HISTORY_URL=$VITE_HISTORY_URL
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY tsconfig.app.json ./
COPY tsconfig.node.json ./
COPY eslint.config.js ./
COPY index.html ./
COPY vite.config.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
