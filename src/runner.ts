import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Bootstrap, type ServiceConfig, type ServiceHandler } from './bootstrapper.js';

const servicePath = process.env.SERVICE_PATH;
if (!servicePath) throw new Error('SERVICE_PATH must point to a service module.');
const moduleUrl = pathToFileURL(path.resolve(process.cwd(), servicePath)).href;
const service = await import(moduleUrl) as { default?: ServiceHandler; config?: ServiceConfig };
if (!service.default || !service.config) throw new Error('Service modules must export a default handler and named config.');
Bootstrap.runService(service.default, service.config);
