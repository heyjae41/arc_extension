# USDC Payment Chrome Extension

Base 네트워크에서 USDC 기반 결제를 수행하는 Chrome 확장 프로그램입니다.

## 기능

- 🔐 MetaMask 및 호환 지갑 연결
- 💰 USDC 잔액 실시간 조회
- 💸 USDC 송금 및 수신
- 📜 거래 내역 조회 및 저장
- 🔔 트랜잭션 완료 알림

## 기술 스택

- **Frontend**: React + TypeScript + Vite
- **Blockchain**: Ethers.js v6
- **State Management**: Zustand
- **Backend**: Supabase (PostgreSQL)
- **Network**: Base Sepolia (테스트넷) / Base (메인넷)

## 개발 환경 설정

### 1. 저장소 클론 및 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.local` 파일을 생성하고 다음 변수를 설정하세요:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Supabase 데이터베이스 설정

**자세한 설정 가이드는 [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)를 참고하세요.**

간단 요약:
1. [Supabase](https://supabase.com)에서 프로젝트 생성 (무료 계정)
2. SQL Editor에서 `api/schema.sql` 파일의 내용 실행
3. Settings > API에서 Project URL과 anon public key 확인
4. 프로젝트 루트에 `.env.local` 파일 생성:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```

### 4. 개발 서버 실행

```bash
npm run dev
```

### 5. 빌드

```bash
npm run build
```

빌드된 파일은 `dist/` 디렉토리에 생성됩니다.

## Chrome 확장 프로그램 설치

1. Chrome 브라우저에서 `chrome://extensions/` 접속
2. 개발자 모드 활성화
3. "압축해제된 확장 프로그램을 로드합니다" 클릭
4. `dist/` 디렉토리 선택

## 사용 방법

1. 확장 프로그램 아이콘 클릭
2. "지갑 연결" 버튼으로 MetaMask 연결
3. 연결 후 USDC 잔액 확인 및 송금 기능 사용

## 네트워크 설정

기본적으로 Base Sepolia 테스트넷을 사용합니다. 메인넷으로 전환하려면:

1. MetaMask에서 Base 네트워크 추가
2. 확장 프로그램에서 네트워크 전환

## 보안 고려사항

- 개인키는 절대 확장 프로그램에 저장되지 않습니다
- 모든 트랜잭션은 MetaMask를 통해 서명됩니다
- 거래 내역은 익명화된 형태로만 저장됩니다

## 라이선스

MIT

