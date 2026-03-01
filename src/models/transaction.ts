export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // ISO 8601 date string
  createdAt: string;
}

export interface Database {
  transactions: Transaction[];
  customCategories: {
    income: string[];
    expense: string[];
  };
}
