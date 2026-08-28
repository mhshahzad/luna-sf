# Luna SF

Luna SF is a compact TypeScript runtime for services triggered by HTTP requests or Redis queues. It intentionally does not include application schemas, business logic, cloud credentials, or database configuration.

## Article

For an in-depth look at the architecture and design decisions behind Luna SF, read the blog post:
[Designing Luna SF: An Exploration into Lightweight Serverless Architecture](https://mhshahzad.com/blog/post/designing-luna-sf-an-exploration-into-lightweight-serverless-architecture-1)

## Install

```bash
npm install luna-sf
```

## HTTP service

```ts
import { type ServiceConfig, type ServiceHandler } from 'luna-sf';

export const config: ServiceConfig = {
  name: 'greeting',
  trigger: 'http',
  method: 'POST',
  path: '/greet'
};

const handler: ServiceHandler<{ name: string }> = async (req, res) => {
  res.json({ message: `Hello, ${req.body.name}!` });
};

export default handler;
```

Run it after compiling the module:

```bash
SERVICE_PATH=./dist/greeting.js npx luna-sf
```

## Queue service

```ts
import { type ServiceConfig, type ServiceHandler } from 'luna-sf';

export const config: ServiceConfig = { name: 'worker', trigger: 'queue', queueName: 'jobs' };
const handler: ServiceHandler<string> = async (req) => console.log(req.body);
export default handler;
```

Set `REDIS_URL` to use a non-default Redis server. `PORT` controls HTTP services (default: `3000`).

## Logging

```ts
import { createLogger } from 'luna-sf';
const logger = createLogger({ namespace: 'billing', format: 'json' });
logger.info('Invoice created', { invoiceId: 'inv_123' });
```

The logger writes only to stdout/stderr. It never sends logs over the network or creates files unless your application does so explicitly.

## Development

```bash
npm install
npm run build
```

Released under the [MIT License](LICENSE).
