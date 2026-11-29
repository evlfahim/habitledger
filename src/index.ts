export const VERSION = '0.1.0';

export function greet(name: string): string {
  return `Hello, ${name}!`;
}

export * from './model/index.js';
export * from './streaks/index.js';
export * from './calendar/index.js';
export * from './review/index.js';
export * from './export/index.js';
export * from './links/index.js';
