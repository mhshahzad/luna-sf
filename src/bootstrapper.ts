import express, { type Request, type Response } from 'express';
import { RedisQueue } from './queue.js';
import { createLogger } from './logger.js';

export interface ServiceRequest<T = unknown> {
  body: T;
  trigger: 'http' | 'queue';
  method?: string;
  path?: string;
  context: { requestId: string; timestamp: Date };
}

export interface ServiceResponse {
  status(code: number): this;
  json(data: unknown): void;
  send(data: string): void;
}

export type ServiceHandler<ReqBody = unknown> = (request: ServiceRequest<ReqBody>, response: ServiceResponse) => Promise<void> | void;

export interface ServiceConfig {
  name: string;
  trigger: 'http' | 'queue';
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE' | 'ALL';
  path?: string;
  queueName?: string;
}

export interface BootstrapOptions { port?: number; redisUrl?: string; }

export class Bootstrap {
  static runService(handler: ServiceHandler, config: ServiceConfig, options: BootstrapOptions = {}): void {
    const logger = createLogger(`luna-sf:${config.name}`);
    const shutdownHandlers: Array<() => Promise<void>> = [];

    if (config.trigger === 'http') {
      const app = express();
      app.use(express.json());
      const handlerWrapper = async (request: Request, response: Response) => {
        const serviceResponse: ServiceResponse = {
          status: (code) => { response.status(code); return serviceResponse; },
          json: (data) => { if (!response.headersSent) response.json(data); },
          send: (data) => { if (!response.headersSent) response.send(data); },
        };
        try {
          await handler({ body: { ...request.params, ...request.query, ...request.body }, trigger: 'http', method: request.method, path: request.path, context: { requestId: crypto.randomUUID(), timestamp: new Date() } }, serviceResponse);
        } catch (error) {
          logger.error(error instanceof Error ? error : String(error));
          if (!response.headersSent) response.status(500).json({ error: 'Internal Server Error' });
        }
      };
      const method = config.method ?? 'POST';
      const route = config.path ?? '/';
      if (method === 'ALL') app.all(route, handlerWrapper);
      else app[method.toLowerCase() as 'get' | 'post' | 'patch' | 'put' | 'delete'](route, handlerWrapper);
      app.get('/health', (_request, response) => response.json({ status: 'healthy', service: config.name }));
      const server = app.listen(options.port ?? Number(process.env.PORT ?? 3000), () => logger.info(`Listening on ${config.path ?? '/'}`));
      shutdownHandlers.push(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
    } else {
      if (!config.queueName) throw new Error('queueName is required for queue-triggered services.');
      const queue = new RedisQueue(options.redisUrl ?? process.env.REDIS_URL ?? 'redis://localhost:6379');
      let active = true;
      const queueResponse: ServiceResponse = {
        status: () => queueResponse,
        json: () => undefined,
        send: () => undefined,
      };
      void (async () => {
        while (active) {
          try {
            const item = await queue.pop(config.queueName!);
            if (item !== null) await handler({ body: item, trigger: 'queue', context: { requestId: crypto.randomUUID(), timestamp: new Date() } }, queueResponse);
          } catch (error) { logger.error(error instanceof Error ? error : String(error)); }
        }
      })();
      shutdownHandlers.push(async () => { active = false; await queue.close(); });
    }

    const shutdown = async () => { await Promise.all(shutdownHandlers.map((close) => close())); process.exit(0); };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  }
}
