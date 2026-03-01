import inquirer from 'inquirer';
import { v4 as uuidv4 } from 'uuid';
import chalk from 'chalk';
import { format } from 'date-fns';
import { addTransaction, getCategories, addCustomCategory } from '../storage/db';
import { Transaction, TransactionType } from '../models/transaction';
import { formatCurrency } from '../utils/format';

export async function addCommand(type?: string): Promise<void> {
  const transactionType = await resolveType(type);

  const categories = getCategories(transactionType);
  const categoryChoices = [...categories, new inquirer.Separator(), 'Add new category...'];

  const answers = await inquirer.prompt([
    {
      type: 'number',
      name: 'amount',
      message: `Amount (${transactionType === 'income' ? chalk.green('income') : chalk.red('expense')}):`,
      validate: (val: number) => {
        if (isNaN(val) || val <= 0) return 'Please enter a positive number';
        return true;
      },
    },
    {
      type: 'list',
      name: 'category',
      message: 'Category:',
      choices: categoryChoices,
      pageSize: 12,
    },
    {
      type: 'input',
      name: 'newCategory',
      message: 'New category name:',
      when: (ans) => ans.category === 'Add new category...',
      validate: (val: string) => (val.trim() ? true : 'Category name cannot be empty'),
    },
    {
      type: 'input',
      name: 'description',
      message: 'Description (optional):',
    },
    {
      type: 'input',
      name: 'date',
      message: 'Date (YYYY-MM-DD, leave blank for today):',
      default: format(new Date(), 'yyyy-MM-dd'),
      validate: (val: string) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return 'Use YYYY-MM-DD format';
        const d = new Date(val);
        if (isNaN(d.getTime())) return 'Invalid date';
        return true;
      },
    },
  ]);

  let category: string = answers.category;
  if (category === 'Add new category...') {
    category = answers.newCategory.trim();
    addCustomCategory(transactionType, category);
  }

  const transaction: Transaction = {
    id: uuidv4(),
    type: transactionType,
    amount: answers.amount,
    category,
    description: answers.description?.trim() || '',
    date: answers.date,
    createdAt: new Date().toISOString(),
  };

  addTransaction(transaction);

  const sign = transactionType === 'income' ? chalk.green('+') : chalk.red('-');
  console.log(
    chalk.bold('\nTransaction added successfully!'),
    `\n  ${sign} ${chalk.bold(formatCurrency(transaction.amount))} · ${transaction.category}`,
    transaction.description ? `· ${chalk.dim(transaction.description)}` : '',
    `\n  Date: ${transaction.date}  ID: ${chalk.dim(transaction.id)}\n`
  );
}

async function resolveType(type?: string): Promise<TransactionType> {
  if (type === 'income' || type === 'expense') return type;

  const { transactionType } = await inquirer.prompt([
    {
      type: 'list',
      name: 'transactionType',
      message: 'Transaction type:',
      choices: [
        { name: chalk.green('Income'), value: 'income' },
        { name: chalk.red('Expense'), value: 'expense' },
      ],
    },
  ]);
  return transactionType as TransactionType;
}
