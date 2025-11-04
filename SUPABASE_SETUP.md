# Supabase 데이터베이스 설정 가이드

이 가이드는 Supabase를 처음 사용하는 분들을 위한 단계별 설정 가이드입니다.

## 1단계: Supabase 프로젝트 생성

### 1.1 Supabase 계정 생성
1. [Supabase 웹사이트](https://supabase.com) 접속
2. "Start your project" 또는 "Sign up" 클릭
3. GitHub, Google 계정으로 로그인하거나 이메일로 가입

### 1.2 새 프로젝트 생성
1. 로그인 후 대시보드에서 "New Project" 클릭
2. 프로젝트 정보 입력:
   - **Name**: `usdc-payment-extension` (원하는 이름)
   - **Database Password**: 강력한 비밀번호 생성 (나중에 필요하니 저장!)
   - **Region**: 가장 가까운 지역 선택 (예: Northeast US (Ohio))
   - **Pricing Plan**: Free 플랜 선택 (해커톤용으로 충분)
3. "Create new project" 클릭
4. 프로젝트 생성 완료까지 1-2분 대기

---

## 2단계: 프로젝트 정보 확인

### 2.1 API 키 및 URL 확인
1. 프로젝트 대시보드에서 왼쪽 메뉴의 **Settings** (⚙️) 클릭
2. **API** 섹션 클릭
3. 다음 정보를 복사해 두세요:
   - **Project URL**: `https://xxxxxxxxxxxxx.supabase.co` 형식
   - **anon public** key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` 형식

### 2.2 환경 변수 설정
프로젝트 루트에 `.env.local` 파일을 생성하고 다음 내용을 추가하세요:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

⚠️ **주의**: `.env.local` 파일은 절대 Git에 커밋하지 마세요! (이미 `.gitignore`에 추가되어 있습니다)

---

## 3단계: 데이터베이스 스키마 생성

### 3.1 SQL Editor 접속
1. Supabase 대시보드 왼쪽 메뉴에서 **SQL Editor** 클릭
2. "New query" 버튼 클릭

### 3.2 스키마 SQL 실행
아래 SQL 코드를 복사하여 SQL Editor에 붙여넣고 실행하세요:

```sql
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
```

### 3.3 실행 방법
1. SQL Editor에 위 코드를 붙여넣기
2. 오른쪽 상단의 **RUN** 버튼 클릭 (또는 `Ctrl+Enter`)
3. 성공 메시지 확인: "Success. No rows returned"

---

## 4단계: 테이블 확인

### 4.1 Table Editor에서 확인
1. 왼쪽 메뉴에서 **Table Editor** 클릭
2. `transactions` 테이블이 생성되었는지 확인
3. 테이블 구조 확인:
   - `id` (UUID, Primary Key)
   - `tx_hash` (Text, Unique)
   - `from_address` (Text)
   - `to_address` (Text)
   - `amount` (Text)
   - `memo` (Text, Nullable)
   - `network` (Text)
   - `created_at` (Timestamp)

### 4.2 테스트 데이터 삽입 (선택사항)
SQL Editor에서 다음 쿼리로 테스트 데이터를 추가할 수 있습니다:

```sql
INSERT INTO transactions (tx_hash, from_address, to_address, amount, memo, network)
VALUES 
  ('0x1234567890abcdef', '0xabc123...', '0xdef456...', '10.50', '테스트 거래', 'base-sepolia'),
  ('0xabcdef1234567890', '0xdef456...', '0xabc123...', '5.25', NULL, 'base-sepolia');
```

Table Editor에서 데이터가 추가되었는지 확인하세요.

---

## 5단계: RLS (Row Level Security) 정책 확인

### 5.1 RLS 활성화 확인
1. Table Editor에서 `transactions` 테이블 클릭
2. 상단의 **Policies** 탭 클릭
3. 두 개의 정책이 생성되어 있는지 확인:
   - "Users can view their own transactions" (SELECT)
   - "Users can insert their own transactions" (INSERT)

### 5.2 보안 참고사항
현재 정책은 개발/해커톤용으로 모든 사용자가 접근 가능합니다. 프로덕션 환경에서는:
- 사용자 인증 기반 정책 추가
- 특정 주소만 접근 가능하도록 제한
- 더 엄격한 권한 설정 필요

---

## 6단계: 확장 프로그램 연결 테스트

### 6.1 환경 변수 재확인
`.env.local` 파일이 올바르게 설정되었는지 확인:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 6.2 확장 프로그램 빌드
```bash
npm run build
```

### 6.3 테스트
1. Chrome 확장 프로그램 로드
2. 지갑 연결
3. USDC 송금 테스트
4. Supabase Table Editor에서 데이터 확인

---

## 문제 해결

### Q1: "relation already exists" 에러
**원인**: 테이블이 이미 존재함  
**해결**: SQL에서 `CREATE TABLE IF NOT EXISTS`를 사용했으므로 무시해도 됩니다.

### Q2: "permission denied" 에러
**원인**: RLS 정책 문제  
**해결**: SQL Editor에서 정책을 다시 실행하세요.

### Q3: 데이터가 저장되지 않음
**원인**: 
- 환경 변수가 올바르지 않음
- Supabase URL/Key가 잘못됨
- 네트워크 연결 문제

**해결**:
1. `.env.local` 파일 확인
2. 브라우저 콘솔에서 에러 확인
3. Supabase 대시보드의 Logs에서 API 호출 확인

### Q4: "invalid api key" 에러
**원인**: 잘못된 API 키 사용  
**해결**: 
- Settings > API에서 `anon public` 키를 다시 확인
- `service_role` 키가 아닌 `anon public` 키를 사용해야 합니다

---

## 유용한 Supabase 기능

### 1. API 문서
- Settings > API에서 자동 생성된 API 문서 확인
- REST API 엔드포인트 및 예제 확인

### 2. Database Logs
- Settings > Logs에서 데이터베이스 쿼리 로그 확인
- 에러 및 성능 문제 디버깅

### 3. Table Editor
- GUI로 데이터 확인 및 수정
- 필터링 및 정렬 기능

### 4. SQL Editor
- 복잡한 쿼리 실행
- 데이터 분석 및 리포트 생성

---

## 다음 단계

1. ✅ Supabase 프로젝트 생성 완료
2. ✅ 테이블 및 인덱스 생성 완료
3. ✅ 환경 변수 설정 완료
4. ✅ 확장 프로그램 연결 테스트 완료

이제 확장 프로그램에서 거래 내역이 Supabase에 자동으로 저장됩니다!

---

## 참고 자료

- [Supabase 공식 문서](https://supabase.com/docs)
- [PostgreSQL 공식 문서](https://www.postgresql.org/docs/)
- [Supabase JavaScript 클라이언트](https://supabase.com/docs/reference/javascript/introduction)

