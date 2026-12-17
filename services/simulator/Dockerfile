FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src ./src
ENV KAFKA_BROKERS=kafka:29092
ENV HEALTH_PORT=8082
EXPOSE 8082
CMD ["npm", "start"]
