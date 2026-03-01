import chalk from 'chalk';
import Table from 'cli-table3';
import { getAllTransactions } from '../storage/db';
import { formatCurrency } from '../utils/format';

export function summaryCommand(): void {
  const transactions = getAllTransactions();

  if (!transactions.length) {
    console.log(chalk.yellow('\nNo transactions yet. Use `cfo add` to get started.\n'));
    return;
  }

  const income = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expense;

  // Category breakdown
  const categoryTotals = new Map<string, { income: number; expense: number }>();
  for (const t of transactions) {
    const entry = categoryTotals.get(t.category) ?? { income: 0, expense: 0 };
    if (t.type === 'income') entry.income += t.amount;
    else entry.expense += t.amount;
    categoryTotals.set(t.category, entry);
  }

  console.log('\n' + chalk.bold.underline('Financial Summary'));
  console.log();

  const summaryTable = new Table({
    style: { head: [], border: [] },
    colWidths: [22, 18],
  });

  summaryTable.push(
    [chalk.green('Total Income'), chalk.green.bold(formatCurrency(income))],
    [chalk.red('Total Expenses'), chalk.red.bold(formatCurrency(expense))],
    ['', ''],
    [
      chalk.bold('Net Balance'),
      balance >= 0
        ? chalk.green.bold(formatCurrency(balance))
        : chalk.red.bold(formatCurrency(balance)),
    ],
    [chalk.dim('Transactions'), chalk.dim(String(transactions.length))]
  );

  console.log(summaryTable.toString());
  console.log();

  if (categoryTotals.size > 0) {
    console.log(chalk.bold.underline('By Category'));
    console.log();

    const catTable = new Table({
      head: [chalk.cyan('Category'), chalk.cyan('Income'), chalk.cyan('Expense'), chalk.cyan('Net')],
      colWidths: [24, 16, 16, 16],
      style: { head: [], border: [] },
    });

    const sortedCategories = Array.from(categoryTotals.entries()).sort(
      (a, b) => b[1].expense + b[1].income - (a[1].expense + a[1].income)
    );

    for (const [cat, totals] of sortedCategories) {
      const net = totals.income - totals.expense;
      catTable.push([
        cat,
        totals.income > 0 ? chalk.green(formatCurrency(totals.income)) : chalk.dim('-'),
        totals.expense > 0 ? chalk.red(formatCurrency(totals.expense)) : chalk.dim('-'),
        net >= 0 ? chalk.green(formatCurrency(net)) : chalk.red(formatCurrency(net)),
      ]);
    }

    console.log(catTable.toString());
    console.log();
  }
}
