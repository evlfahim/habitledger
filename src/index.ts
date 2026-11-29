export const VERSION = '0.1.0';

export function greet(name: string): string {
  return `Hello, ${name}!`;
}

export * from './model';
export * from './streaks';
export * from './calendar';
export * from './review';
export * from './export';
export * from './links';
