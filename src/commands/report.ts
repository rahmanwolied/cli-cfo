import chalk from 'chalk';
import Table from 'cli-table3';
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { getAllTransactions } from '../storage/db';
import { Transaction } from '../models/transaction';
import { formatCurrency } from '../utils/format';

interface ReportOptions {
  month?: string; // YYYY-MM
  year?: string;  // YYYY
}

export function reportCommand(options: ReportOptions): void {
  const transactions = getAllTransactions();

  if (!transactions.length) {
    console.log(chalk.yellow('\nNo transactions to report on.\n'));
    return;
  }

  if (options.month) {
    monthlyReport(transactions, options.month);
  } else if (options.year) {
    yearlyReport(transactions, options.year);
  } else {
    // Default: current month
    const currentMonth = format(new Date(), 'yyyy-MM');
    monthlyReport(transactions, currentMonth);
  }
}

function monthlyReport(transactions: Transaction[], month: string): void {
  const monthStart = startOfMonth(parseISO(`${month}-01`));
  const monthEnd = endOfMonth(parseISO(`${month}-01`));

  const filtered = transactions.filter((t) =>
    isWithinInterval(parseISO(t.date), { start: monthStart, end: monthEnd })
  );

  const label = format(monthStart, 'MMMM yyyy');
  console.log(`\n${chalk.bold.underline(`Monthly Report — ${label}`)}\n`);

  if (!filtered.length) {
    console.log(chalk.yellow(`No transactions in ${label}.\n`));
    return;
  }

  printReport(filtered);
}

function yearlyReport(transactions: Transaction[], year: string): void {
  const filtered = transactions.filter((t) => t.date.startsWith(year));

  console.log(`\n${chalk.bold.underline(`Yearly Report — ${year}`)}\n`);

  if (!filtered.length) {
    console.log(chalk.yellow(`No transactions in ${year}.\n`));
    return;
  }

  // Group by month
  const byMonth = new Map<string, Transaction[]>();
  for (const t of filtered) {
    const m = t.date.slice(0, 7); // YYYY-MM
    const arr = byMonth.get(m) ?? [];
    arr.push(t);
    byMonth.set(m, arr);
  }

  const monthTable = new Table({
    head: [chalk.cyan('Month'), chalk.cyan('Income'), chalk.cyan('Expense'), chalk.cyan('Net'), chalk.cyan('Txns')],
    colWidths: [16, 16, 16, 16, 8],
    style: { head: [], border: [] },
  });

  let totalIncome = 0;
  let totalExpense = 0;

  const sortedMonths = Array.from(byMonth.keys()).sort();
  for (const m of sortedMonths) {
    const txns = byMonth.get(m)!;
    const inc = txns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const exp = txns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net = inc - exp;
    totalIncome += inc;
    totalExpense += exp;

    monthTable.push([
      format(parseISO(`${m}-01`), 'MMM yyyy'),
      chalk.green(formatCurrency(inc)),
      chalk.red(formatCurrency(exp)),
      net >= 0 ? chalk.green(formatCurrency(net)) : chalk.red(formatCurrency(net)),
      String(txns.length),
    ]);
  }

  const totalNet = totalIncome - totalExpense;
  monthTable.push(
    ['', '', '', '', ''],
    [
      chalk.bold('Total'),
      chalk.green.bold(formatCurrency(totalIncome)),
      chalk.red.bold(formatCurrency(totalExpense)),
      totalNet >= 0 ? chalk.green.bold(formatCurrency(totalNet)) : chalk.red.bold(formatCurrency(totalNet)),
      chalk.bold(String(filtered.length)),
    ]
  );

  console.log(monthTable.toString());
  console.log();

  printReport(filtered);
}

function printReport(transactions: Transaction[]): void {
  const income = transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const expense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const net = income - expense;

  // Summary row
  const summaryTable = new Table({
    style: { head: [], border: [] },
    colWidths: [22, 18],
  });

  summaryTable.push(
    [chalk.green('Income'), chalk.green.bold(formatCurrency(income))],
    [chalk.red('Expenses'), chalk.red.bold(formatCurrency(expense))],
    ['', ''],
    [
      chalk.bold('Net'),
      net >= 0 ? chalk.green.bold(formatCurrency(net)) : chalk.red.bold(formatCurrency(net)),
    ]
  );

  console.log(summaryTable.toString());
  console.log();

  // Category breakdown
  const byCat = new Map<string, { type: Transaction['type']; total: number }>();
  for (const t of transactions) {
    const entry = byCat.get(t.category) ?? { type: t.type, total: 0 };
    entry.total += t.amount;
    byCat.set(t.category, entry);
  }

  if (byCat.size > 0) {
    console.log(chalk.bold('Category Breakdown:\n'));
    const catTable = new Table({
      head: [chalk.cyan('Category'), chalk.cyan('Type'), chalk.cyan('Total')],
      colWidths: [26, 12, 18],
      style: { head: [], border: [] },
    });

    const sorted = Array.from(byCat.entries()).sort((a, b) => b[1].total - a[1].total);
    for (const [cat, { type, total }] of sorted) {
      catTable.push([
        cat,
        type === 'income' ? chalk.green('income') : chalk.red('expense'),
        type === 'income' ? chalk.green(formatCurrency(total)) : chalk.red(formatCurrency(total)),
      ]);
    }

    console.log(catTable.toString());
    console.log();
  }
}
