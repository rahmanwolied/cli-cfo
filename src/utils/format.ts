import chalk from 'chalk';
import { format, parseISO } from 'date-fns';
import { Transaction } from '../models/transaction';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'MMM dd, yyyy');
  } catch {
    return dateStr;
  }
}

export function colorAmount(amount: number, type: Transaction['type']): string {
  const formatted = formatCurrency(amount);
  return type === 'income' ? chalk.green(formatted) : chalk.red(formatted);
}

export function colorType(type: Transaction['type']): string {
  return type === 'income' ? chalk.green('income') : chalk.red('expense');
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + '...';
}
