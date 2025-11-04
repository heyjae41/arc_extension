import { ethers } from 'ethers';

/**
 * 트랜잭션 에러 메시지를 사용자 친화적으로 변환
 */
export function formatTransactionError(error: any): string {
  if (!error) return '알 수 없는 오류가 발생했습니다.';

  // 사용자 취소
  if (error.code === 'ACTION_REJECTED' || error.code === 4001) {
    return '트랜잭션이 취소되었습니다.';
  }

  // Gas 부족
  if (error.code === 'UNPREDICTABLE_GAS_LIMIT' || error.message?.includes('gas')) {
    return 'Gas 부족으로 인해 트랜잭션을 실행할 수 없습니다.';
  }

  // 잔액 부족
  if (
    error.message?.includes('insufficient funds') ||
    error.message?.includes('잔액')
  ) {
    return '잔액이 부족합니다.';
  }

  // 네트워크 오류
  if (error.code === 'NETWORK_ERROR' || error.message?.includes('network')) {
    return '네트워크 연결에 실패했습니다. 네트워크를 확인해주세요.';
  }

  // 원본 메시지 반환
  return error.reason || error.message || '알 수 없는 오류가 발생했습니다.';
}

/**
 * 트랜잭션 해시를 짧게 표시
 */
export function formatTxHash(hash: string, start = 6, end = 4): string {
  if (!hash || hash.length < start + end) return hash;
  return `${hash.slice(0, start)}...${hash.slice(-end)}`;
}

/**
 * 트랜잭션 상태를 한글로 변환
 */
export function formatTransactionStatus(
  status: 'pending' | 'confirmed' | 'failed'
): string {
  const statusMap = {
    pending: '대기 중',
    confirmed: '완료',
    failed: '실패',
  };
  return statusMap[status] || status;
}

/**
 * USDC 금액 포맷팅
 */
export function formatUSDC(amount: string | number): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return num.toLocaleString('ko-KR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

