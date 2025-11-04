-- Supabase PostgreSQL Schema for USDC Payment Extension

-- Transactions 테이블
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_hash TEXT NOT NULL UNIQUE,
  from_address TEXT NOT NULL,
  to_address TEXT NOT NULL,
  amount TEXT NOT NULL,
  memo TEXT,
  network TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_transactions_from ON transactions(from_address);
CREATE INDEX IF NOT EXISTS idx_transactions_to ON transactions(to_address);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);

-- RLS (Row Level Security) 정책 설정
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- 모든 사용자가 자신의 거래만 조회할 수 있도록 정책 설정
CREATE POLICY "Users can view their own transactions"
  ON transactions
  FOR SELECT
  USING (true); -- 프로덕션에서는 더 엄격한 정책 적용 필요

CREATE POLICY "Users can insert their own transactions"
  ON transactions
  FOR INSERT
  WITH CHECK (true); -- 프로덕션에서는 인증 검증 추가 필요

