export interface Transaction {
  type: string;
  amount: number;
  method?: string;
  channel?: string;
  trx?: string;
  status: string;
  date?: string;
  timestamp: number;
  orderNum?: string;
  note?: string;
  wagerAdded?: boolean;
}

export interface Bet {
  market: '30s' | '1m' | '3m' | '5m';
  period: string;
  selection: string | number;
  amount: number;
  status: 'PENDING' | 'WIN' | 'LOSS';
  wonAmt?: number;
  date: string;
  timestamp: number;
}

export interface GiftClaim {
  code: string;
  amount: number;
  date: string;
  timestamp: number;
  note?: string;
}

export interface WalletInfo {
  type: string;
  num: string;
}

export interface UserReferralInfo {
  count: number;
  depSum: number;
  betSum: number;
  commission: number;
}

export interface UserData {
  phone: string;
  pass: string;
  uid: number;
  name?: string;
  email?: string;
  balance: number;
  deviceId?: string;
  wager_left?: number;
  referrer?: string | null;
  joinDate?: string;
  last_commission_date?: string;
  referrals?: UserReferralInfo;
  giftHistory?: GiftClaim[];
  betHistory?: Bet[];
  transactions?: Transaction[];
  avatar?: string;
  wallet?: WalletInfo;
  isAdmin?: boolean;
  role?: 'admin' | 'user';
}

export interface GameRecord {
  period: string;
  num: number;
  size: 'Big' | 'Small';
}

export interface SupportMessage {
  sender: 'user' | 'admin';
  type: 'text' | 'image';
  content: string;
  timestamp: number;
}
