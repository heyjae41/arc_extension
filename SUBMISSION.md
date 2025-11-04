# USDC Payment Chrome Extension - 해커톤 제출 자료

## 프로젝트 개요

Base 네트워크에서 USDC 기반 결제를 수행하는 Chrome 확장 프로그램입니다. 사용자는 MetaMask를 통해 지갑을 연결하고, USDC를 송금하고 수신하며, 거래 내역을 관리할 수 있습니다.

## 주요 기능

### 1. 지갑 연결 및 관리
- MetaMask 및 호환 지갑 연결
- 지갑 주소 표시 및 연결 해제
- 자동 재연결 기능

### 2. USDC 잔액 조회
- 실시간 USDC 잔액 표시
- 수동 새로고침 기능
- 네트워크별 잔액 자동 업데이트

### 3. 네트워크 관리
- Base Sepolia (테스트넷) 지원
- Base Mainnet 지원
- 원클릭 네트워크 전환
- 네트워크 자동 추가 기능

### 4. USDC 송금
- 간편한 송금 인터페이스
- 주소 및 금액 유효성 검사
- Gas 자동 추정 및 20% 여유 추가
- 트랜잭션 상태 실시간 추적
- 송금 후 잔액 자동 업데이트
- 실패 시 재시도 기능

### 5. 거래 내역 관리
- 송금/수신 내역 조회
- 필터링 기능 (전체/송금/수신)
- 정렬 기능 (날짜/금액)
- 검색 기능 (주소, 해시, 메모)
- 블록 탐색기 연동
- 자동 새로고침 (30초 간격)

### 6. 알림 시스템
- Chrome 알림으로 트랜잭션 완료 알림
- 트랜잭션 실패 알림
- 블록 탐색기 바로가기

## 기술 스택

### Frontend
- **React 18** + **TypeScript**: UI 프레임워크
- **Vite**: 빌드 도구
- **Zustand**: 상태 관리
- **CSS3**: 스타일링

### Blockchain
- **Ethers.js v6**: 이더리움 상호작용
- **Base Network**: L2 네트워크
- **USDC**: 스테이블코인

### Backend
- **Supabase**: PostgreSQL 데이터베이스
- **PostgreSQL**: 거래 내역 저장

### Chrome Extension
- **Manifest V3**: 최신 확장 프로그램 API
- **Service Worker**: 백그라운드 작업
- **Content Scripts**: 웹사이트 상호작용 (향후 확장)

## 아키텍처

```
extension/
├── popup/              # 메인 UI (팝업)
│   ├── components/     # React 컴포넌트
│   ├── App.tsx         # 메인 앱
│   └── index.tsx       # 진입점
├── background/         # Service Worker
├── content/           # Content Scripts
├── store/             # Zustand 상태 관리
├── api/               # 백엔드 API 클라이언트
├── config/            # 설정 파일
├── utils/             # 유틸리티 함수
└── types/             # TypeScript 타입 정의
```

## 설치 및 실행

### 1. 환경 변수 설정

`.env.local` 파일 생성:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 빌드

```bash
npm run build
```

### 4. Chrome 확장 프로그램 설치

1. Chrome에서 `chrome://extensions/` 접속
2. 개발자 모드 활성화
3. "압축해제된 확장 프로그램을 로드합니다" 클릭
4. `dist/` 디렉토리 선택

### 5. Supabase 데이터베이스 설정

1. Supabase 프로젝트 생성
2. SQL Editor에서 `api/schema.sql` 실행
3. 환경 변수에 URL과 Anon Key 추가

## 데모 시나리오

### 시나리오 1: 기본 사용 플로우
1. 확장 프로그램 아이콘 클릭
2. "지갑 연결" 버튼 클릭
3. MetaMask에서 계정 선택 및 승인
4. USDC 잔액 확인
5. 수신 주소 입력
6. 금액 입력 (예: 10 USDC)
7. 메모 입력 (선택)
8. "송금하기" 버튼 클릭
9. MetaMask에서 트랜잭션 승인
10. 트랜잭션 완료 알림 확인
11. 거래 내역에서 송금 확인

### 시나리오 2: 거래 내역 관리
1. "거래 내역" 탭 클릭
2. "송금" 필터 선택하여 송금만 확인
3. 검색창에 주소 입력하여 특정 거래 검색
4. "금액 높은순" 정렬 선택
5. 거래 항목 클릭하여 블록 탐색기에서 확인

### 시나리오 3: 네트워크 전환
1. 현재 Base Sepolia 네트워크 확인
2. "Base Mainnet" 버튼 클릭
3. MetaMask에서 네트워크 전환 승인
4. 잔액 자동 업데이트 확인

## 보안 고려사항

1. **개인키 관리**: 개인키는 절대 확장 프로그램에 저장되지 않으며, MetaMask에서만 관리됩니다.
2. **트랜잭션 서명**: 모든 트랜잭션은 MetaMask를 통해 서명됩니다.
3. **데이터 저장**: 지갑 주소만 로컬에 저장되며, 민감한 정보는 저장하지 않습니다.
4. **백엔드 보안**: Supabase RLS 정책을 통한 데이터 접근 제어 (프로덕션에서는 더 엄격한 정책 필요).

## 향후 개선 사항

1. **온체인 데이터 조회**: Supabase 없이도 온체인에서 거래 내역 조회
2. **QR 코드 지원**: 주소를 QR 코드로 표시
3. **다중 지갑 지원**: 여러 지갑 동시 관리
4. **거래 내역 내보내기**: CSV/JSON 형식으로 내보내기
5. **가격 정보**: USDC/USD 환율 표시
6. **다크 모드**: 다크 테마 지원
7. **다국어 지원**: 영어 및 기타 언어 지원

## 제출 자료

### 1. 코드 저장소
- GitHub 저장소 URL
- 주요 파일 설명
- README.md

### 2. 데모 영상
- 기능 시연 영상
- 주요 사용 시나리오

### 3. 프레젠테이션
- 프로젝트 소개
- 기술 스택 설명
- 주요 기능 시연
- 향후 개선 계획

### 4. 문서
- README.md: 설치 및 사용 가이드
- QA_CHECKLIST.md: 테스트 체크리스트
- SUBMISSION.md: 제출 자료 (본 문서)

## 팀 정보

- **프로젝트명**: USDC Payment Chrome Extension
- **개발 기간**: 해커톤 기간
- **버전**: 0.1.0

## 라이선스

MIT License

## 문의

프로젝트 관련 문의사항이 있으시면 이슈를 등록해 주세요.

