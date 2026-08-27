import util from 'node:util';

export type LogLevel = 'trace' | 'debug' | 'info' | 'success' | 'warn' | 'error';

export interface LoggerOptions {
  namespace?: string;
  minLevel?: LogLevel;
  format?: 'text' | 'json';
  timestamps?: boolean;
  useColors?: boolean;
}

export type LogMetadata = Record<string, unknown>;

const priorities: Record<LogLevel, number> = { trace: 10, debug: 20, info: 30, success: 30, warn: 40, error: 50 };
const colors: Record<LogLevel, string> = { trace: '\\x1b[90m', debug: '\\x1b[36m', info: '\\x1b[34m', success: '\\x1b[32m', warn: '\\x1b[33m', error: '\\x1b[31m' };

export class Logger {
  private readonly options: Required<LoggerOptions>;

  constructor(options: LoggerOptions | string = {}) {
    const input = typeof options === 'string' ? { namespace: options } : options;
    const level = process.env.LOG_LEVEL?.toLowerCase() as LogLevel | undefined;
    this.options = {
      namespace: input.namespace ?? 'App',
      minLevel: input.minLevel ?? (level && priorities[level] ? level : 'info'),
      format: input.format ?? (process.env.LOG_FORMAT === 'json' ? 'json' : 'text'),
      timestamps: input.timestamps ?? true,
      useColors: input.useColors ?? Boolean(process.stdout.isTTY && !process.env.NO_COLOR && input.format !== 'json'),
    };
  }

  child(namespace: string): Logger {
    return new Logger({ ...this.options, namespace: `${this.options.namespace}:${namespace}` });
  }

  log(level: LogLevel, message: string | Error, metadata?: LogMetadata): void {
    if (priorities[level] < priorities[this.options.minLevel]) return;
    const text = typeof message === 'string' ? message : message.message;
    const entry = { timestamp: new Date().toISOString(), level, service: this.options.namespace, message: text, ...(metadata ? { metadata } : {}) };
    const output = this.options.format === 'json'
      ? JSON.stringify(entry)
      : `${this.options.timestamps ? `${entry.timestamp} ` : ''}${this.options.useColors ? `${colors[level]}[${level.toUpperCase()}]\\x1b[0m` : `[${level.toUpperCase()}]`} [${entry.service}] ${text}${metadata && Object.keys(metadata).length ? ` ${util.inspect(metadata, { colors: this.options.useColors, depth: 4 })}` : ''}`;
    (level === 'error' ? console.error : level === 'warn' ? console.warn : console.log)(output);
  }

  trace(message: string | Error, metadata?: LogMetadata): void { this.log('trace', message, metadata); }
  debug(message: string | Error, metadata?: LogMetadata): void { this.log('debug', message, metadata); }
  info(message: string | Error, metadata?: LogMetadata): void { this.log('info', message, metadata); }
  success(message: string | Error, metadata?: LogMetadata): void { this.log('success', message, metadata); }
  warn(message: string | Error, metadata?: LogMetadata): void { this.log('warn', message, metadata); }
  error(message: string | Error, metadata?: LogMetadata): void { this.log('error', message, metadata); }
}

export const createLogger = (options: LoggerOptions | string = {}) => new Logger(options);
