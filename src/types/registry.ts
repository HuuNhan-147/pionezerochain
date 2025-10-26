export interface AccountData {
  accountId: string;
  accountName: string;
  description: string;
  status?: string;
  processes?: string;
  isActive: boolean;
  batches?: string[];
}

export interface BatchData {
  batchId: string;
  status: string;
  processes: string;
  updatedAt: number;
}

export interface AccountWithHistory {
  account: AccountData;
  history: BatchData[];
}