import { Kafka } from "kafkajs";

const kafka = new Kafka({ clientId: "simulator", brokers: ["localhost:9092"] });
const producer = kafka.producer();

const prices: Record<string, number> = { AAPL: 189, MSFT: 411, NVDA: 902, TSLA: 178 };

async function main() {
  await producer.connect();
  setInterval(async () => {
    const messages = Object.keys(prices).map((symbol) => {
      prices[symbol] *= 1 + (Math.random() - 0.5) * 0.002; // small random walk
      return {
        key: symbol,
        value: JSON.stringify({ symbol, price: +prices[symbol].toFixed(2), ts: Date.now() }),
      };
    });
    await producer.send({ topic: "ticks", messages });
  }, 100);
  console.log("Simulator running...");
}

main();