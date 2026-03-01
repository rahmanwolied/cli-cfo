import chalk from 'chalk';
import inquirer from 'inquirer';
import { getCategories, addCustomCategory } from '../storage/db';

export function listCategories(): void {
  const incomeCategories = getCategories('income');
  const expenseCategories = getCategories('expense');

  console.log('\n' + chalk.bold.underline('Income Categories') + '\n');
  incomeCategories.forEach((c) => console.log(chalk.green('  + ') + c));

  console.log('\n' + chalk.bold.underline('Expense Categories') + '\n');
  expenseCategories.forEach((c) => console.log(chalk.red('  - ') + c));
  console.log();
}

export async function addCategoryCommand(): Promise<void> {
  const { type, name } = await inquirer.prompt([
    {
      type: 'list',
      name: 'type',
      message: 'Category type:',
      choices: [
        { name: chalk.green('Income'), value: 'income' },
        { name: chalk.red('Expense'), value: 'expense' },
      ],
    },
    {
      type: 'input',
      name: 'name',
      message: 'Category name:',
      validate: (val: string) => (val.trim() ? true : 'Name cannot be empty'),
    },
  ]);

  addCustomCategory(type as 'income' | 'expense', name.trim());
  console.log(chalk.green(`\nCategory "${name.trim()}" added to ${type} categories.\n`));
}
