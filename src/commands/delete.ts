import inquirer from 'inquirer';
import chalk from 'chalk';
import { getAllTransactions, deleteTransaction } from '../storage/db';
import { formatCurrency, formatDate, colorType } from '../utils/format';

export async function deleteCommand(id?: string): Promise<void> {
  const transactions = getAllTransactions();

  if (!transactions.length) {
    console.log(chalk.yellow('\nNo transactions to delete.\n'));
    return;
  }

  let targetId = id;

  if (!targetId) {
    const sorted = [...transactions].sort((a, b) => (a.date < b.date ? 1 : -1));

    const { selected } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selected',
        message: 'Select transaction to delete:',
        choices: sorted.map((t) => ({
          name: `${formatDate(t.date)}  ${colorType(t.type).padEnd(10)}  ${t.category.padEnd(20)}  ${formatCurrency(t.amount).padStart(10)}  ${chalk.dim(t.id.slice(0, 8))}`,
          value: t.id,
        })),
        pageSize: 15,
      },
    ]);
    targetId = selected as string;
  }

  const transaction = transactions.find((t) => t.id === targetId || t.id.startsWith(targetId!));

  if (!transaction) {
    console.log(chalk.red(`\nNo transaction found with ID: ${targetId}\n`));
    return;
  }

  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: `Delete ${colorType(transaction.type)} of ${chalk.bold(formatCurrency(transaction.amount))} (${transaction.category}) on ${formatDate(transaction.date)}?`,
      default: false,
    },
  ]);

  if (!confirm) {
    console.log(chalk.dim('\nDeletion cancelled.\n'));
    return;
  }

  const deleted = deleteTransaction(transaction.id);
  if (deleted) {
    console.log(chalk.green('\nTransaction deleted successfully.\n'));
  } else {
    console.log(chalk.red('\nFailed to delete transaction.\n'));
  }
}
