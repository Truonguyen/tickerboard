import { createServer } from "node:http";
import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "simulator",
  brokers: (process.env.KAFKA_BROKERS ?? "localhost:9092")
    .split(",")
    .map((broker) => broker.trim()),
});
const producer = kafka.producer();
const healthPort = Number(process.env.HEALTH_PORT ?? 8082);

const prices: Record<string, number> = {
  AAPL: 189,
  MSFT: 411,
  NVDA: 902,
  AMZN: 208,
  TSLA: 178,
};
let producerConnected = false;
let lastPublishedAt = 0;
let lastPublishError: unknown;

async function main() {
  await producer.connect();
  producerConnected = true;

  const healthServer = createServer((request, response) => {
    if (request.method !== "GET" || request.url !== "/health") {
      response.writeHead(404).end();
      return;
    }

    const healthy =
      producerConnected &&
      lastPublishError === undefined &&
      Date.now() - lastPublishedAt < 5000;
    response.writeHead(healthy ? 200 : 503, {
      "content-type": "application/json",
    });
    response.end(JSON.stringify({ status: healthy ? "ok" : "unavailable" }));
  });
  healthServer.listen(healthPort);
  healthServer.on("error", (error) => {
    console.error("Simulator health server error", error);
  });

  const publishTicks = async () => {
    const messages = Object.keys(prices).map((symbol) => {
      prices[symbol] *= 1 + (Math.random() - 0.5) * 0.002; // small random walk
      return {
        key: symbol,
        value: JSON.stringify({ symbol, price: +prices[symbol].toFixed(2), ts: Date.now() }),
      };
    });
    try {
      await producer.send({ topic: "ticks", messages });
      lastPublishedAt = Date.now();
      lastPublishError = undefined;
    } catch (error) {
      lastPublishError = error;
      console.error("Failed to publish ticks", error);
    }
  };

  const interval = setInterval(() => {
    void publishTicks();
  }, 100);
  console.log(`Simulator running; health on :${healthPort}/health`);

  const shutdown = async () => {
    clearInterval(interval);
    producerConnected = false;
    await producer.disconnect();
    await new Promise<void>((resolve, reject) => {
      healthServer.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  };

  process.once("SIGINT", () => {
    void shutdown().catch((error: unknown) => {
      console.error("Simulator shutdown failed", error);
      process.exitCode = 1;
    });
  });
  process.once("SIGTERM", () => {
    void shutdown().catch((error: unknown) => {
      console.error("Simulator shutdown failed", error);
      process.exitCode = 1;
    });
  });
}

main();