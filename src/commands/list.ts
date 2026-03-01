import Table from 'cli-table3';
import chalk from 'chalk';
import { parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { getAllTransactions } from '../storage/db';
import { Transaction } from '../models/transaction';
import { formatCurrency, formatDate, colorType, truncate } from '../utils/format';

interface ListOptions {
  type?: string;
  category?: string;
  from?: string;
  to?: string;
  limit?: string;
}

export function listCommand(options: ListOptions): void {
  let transactions = getAllTransactions();

  if (!transactions.length) {
    console.log(chalk.yellow('\nNo transactions found. Use `cfo add` to record one.\n'));
    return;
  }

  // Apply filters
  if (options.type === 'income' || options.type === 'expense') {
    transactions = transactions.filter((t) => t.type === options.type);
  }

  if (options.category) {
    const cat = options.category.toLowerCase();
    transactions = transactions.filter((t) => t.category.toLowerCase().includes(cat));
  }

  if (options.from || options.to) {
    transactions = filterByDate(transactions, options.from, options.to);
  }

  // Sort by date descending
  transactions.sort((a, b) => (a.date < b.date ? 1 : -1));

  const limit = options.limit ? parseInt(options.limit, 10) : undefined;
  if (limit && limit > 0) {
    transactions = transactions.slice(0, limit);
  }

  if (!transactions.length) {
    console.log(chalk.yellow('\nNo transactions match the given filters.\n'));
    return;
  }

  const table = new Table({
    head: [
      chalk.cyan('Date'),
      chalk.cyan('Type'),
      chalk.cyan('Category'),
      chalk.cyan('Description'),
      chalk.cyan('Amount'),
      chalk.cyan('ID'),
    ],
    colWidths: [14, 10, 22, 28, 14, 10],
    style: { head: [], border: [] },
  });

  for (const t of transactions) {
    const amountStr =
      t.type === 'income'
        ? chalk.green(formatCurrency(t.amount))
        : chalk.red(formatCurrency(t.amount));
    table.push([
      formatDate(t.date),
      colorType(t.type),
      truncate(t.category, 20),
      truncate(t.description || '-', 26),
      amountStr,
      chalk.dim(t.id.slice(0, 8)),
    ]);
  }

  console.log(`\n${chalk.bold('Transactions')} (${transactions.length} shown)\n`);
  console.log(table.toString());
  console.log();
}

function filterByDate(
  transactions: Transaction[],
  from?: string,
  to?: string
): Transaction[] {
  return transactions.filter((t) => {
    const date = parseISO(t.date);
    if (from && to) {
      return isWithinInterval(date, {
        start: startOfDay(parseISO(from)),
        end: endOfDay(parseISO(to)),
      });
    }
    if (from) return date >= startOfDay(parseISO(from));
    if (to) return date <= endOfDay(parseISO(to));
    return true;
  });
}
