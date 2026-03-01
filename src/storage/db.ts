import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { Database, Transaction } from '../models/transaction';
import { DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES } from '../utils/categories';

const DATA_DIR = path.join(os.homedir(), '.cli-cfo');
const DB_FILE = path.join(DATA_DIR, 'data.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getDefaultDb(): Database {
  return {
    transactions: [],
    customCategories: {
      income: [],
      expense: [],
    },
  };
}

export function loadDb(): Database {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    return getDefaultDb();
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as Database;
  } catch {
    return getDefaultDb();
  }
}

export function saveDb(db: Database): void {
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

export function addTransaction(transaction: Transaction): void {
  const db = loadDb();
  db.transactions.push(transaction);
  saveDb(db);
}

export function getAllTransactions(): Transaction[] {
  return loadDb().transactions;
}

export function deleteTransaction(id: string): boolean {
  const db = loadDb();
  const before = db.transactions.length;
  db.transactions = db.transactions.filter((t) => t.id !== id);
  if (db.transactions.length < before) {
    saveDb(db);
    return true;
  }
  return false;
}

export function getCategories(type: 'income' | 'expense'): string[] {
  const db = loadDb();
  const defaults = type === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;
  return [...defaults, ...db.customCategories[type]];
}

export function addCustomCategory(type: 'income' | 'expense', category: string): void {
  const db = loadDb();
  if (!db.customCategories[type].includes(category)) {
    db.customCategories[type].push(category);
    saveDb(db);
  }
}

export function getDbPath(): string {
  return DB_FILE;
}
