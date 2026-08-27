import { Redis } from 'ioredis';

export class RedisQueue {
  private readonly client: Redis;

  constructor(redisUrl: string) {
    this.client = new Redis(redisUrl, { maxRetriesPerRequest: null });
  }

  push(queueName: string, value: string): Promise<number> {
    return this.client.lpush(queueName, value);
  }

  async pop(queueName: string, timeoutSeconds = 2): Promise<string | null> {
    const result = await this.client.brpop(queueName, timeoutSeconds);
    return result?.[1] ?? null;
  }

  async close(): Promise<void> {
    await this.client.quit();
  }
}
