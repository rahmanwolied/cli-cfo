#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { addCommand } from './commands/add';
import { listCommand } from './commands/list';
import { deleteCommand } from './commands/delete';
import { summaryCommand } from './commands/summary';
import { reportCommand } from './commands/report';
import { listCategories, addCategoryCommand } from './commands/categories';
import { getDbPath } from './storage/db';

const program = new Command();

program
  .name('cfo')
  .description(chalk.bold('CFO') + ' — your personal CLI finance tracker')
  .version('1.0.0');

// ── add ──────────────────────────────────────────────────────────────────────
program
  .command('add [type]')
  .description('Add a new income or expense transaction')
  .action(async (type?: string) => {
    await addCommand(type);
  });

// ── list ─────────────────────────────────────────────────────────────────────
program
  .command('list')
  .description('List transactions with optional filters')
  .option('-t, --type <type>', 'Filter by type: income | expense')
  .option('-c, --category <category>', 'Filter by category (partial match)')
  .option('-f, --from <date>', 'Start date (YYYY-MM-DD)')
  .option('-T, --to <date>', 'End date (YYYY-MM-DD)')
  .option('-n, --limit <number>', 'Limit number of results')
  .action((options) => {
    listCommand(options);
  });

// ── delete ───────────────────────────────────────────────────────────────────
program
  .command('delete [id]')
  .alias('rm')
  .description('Delete a transaction by ID (or pick interactively)')
  .action(async (id?: string) => {
    await deleteCommand(id);
  });

// ── summary ──────────────────────────────────────────────────────────────────
program
  .command('summary')
  .alias('s')
  .description('Show total balance and category breakdown')
  .action(() => {
    summaryCommand();
  });

// ── report ───────────────────────────────────────────────────────────────────
program
  .command('report')
  .alias('r')
  .description('Generate a financial report (default: current month)')
  .option('-m, --month <YYYY-MM>', 'Report for a specific month')
  .option('-y, --year <YYYY>', 'Report for a full year')
  .action((options) => {
    reportCommand(options);
  });

// ── categories ───────────────────────────────────────────────────────────────
const cat = program.command('categories').alias('cat').description('Manage categories');

cat
  .command('list')
  .description('List all available categories')
  .action(() => {
    listCategories();
  });

cat
  .command('add')
  .description('Add a custom category')
  .action(async () => {
    await addCategoryCommand();
  });

// ── info ─────────────────────────────────────────────────────────────────────
program
  .command('info')
  .description('Show data file location and app info')
  .action(() => {
    console.log(`\n${chalk.bold('CFO — Personal Finance Tracker')}`);
    console.log(`  Version : 1.0.0`);
    console.log(`  Data    : ${chalk.cyan(getDbPath())}\n`);
  });

program.parse(process.argv);
