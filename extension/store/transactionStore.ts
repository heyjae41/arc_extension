import { create } from 'zustand';

export interface TransactionStatus {
  id: string;
  txHash: string;
  status: 'pending' | 'confirmed' | 'failed';
  from: string;
  to: string;
  amount: string;
  network: string;
  error?: string;
  timestamp: number;
}

interface TransactionState {
  pendingTransactions: TransactionStatus[];
  addPendingTransaction: (tx: Omit<TransactionStatus, 'id' | 'timestamp'>) => string;
  updateTransactionStatus: (
    id: string,
    status: 'confirmed' | 'failed',
    error?: string
  ) => void;
  removeTransaction: (id: string) => void;
  clearPendingTransactions: () => void;
}

export const useTransactionStore = create<TransactionState>((set) => ({
  pendingTransactions: [],

  addPendingTransaction: (tx) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newTx: TransactionStatus = {
      ...tx,
      id,
      timestamp: Date.now(),
    };
    set((state) => ({
      pendingTransactions: [...state.pendingTransactions, newTx],
    }));
    return id;
  },

  updateTransactionStatus: (id, status, error) => {
    set((state) => ({
      pendingTransactions: state.pendingTransactions.map((tx) =>
        tx.id === id ? { ...tx, status, error } : tx
      ),
    }));
  },

  removeTransaction: (id) => {
    set((state) => ({
      pendingTransactions: state.pendingTransactions.filter((tx) => tx.id !== id),
    }));
  },

  clearPendingTransactions: () => {
    set({ pendingTransactions: [] });
  },
}));

