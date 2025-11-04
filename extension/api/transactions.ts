import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface TransactionData {
  txHash: string;
  from: string;
  to: string;
  amount: string;
  memo: string | null;
  network: string;
}

export async function saveTransaction(data: TransactionData) {
  // Supabase가 설정되지 않은 경우 조용히 실패
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('Supabase가 설정되지 않았습니다. 트랜잭션은 로컬에만 저장됩니다.');
    return;
  }

  try {
    // 중복 체크: 같은 txHash가 이미 있으면 업데이트하지 않음
    const { data: existing } = await supabase
      .from('transactions')
      .select('tx_hash')
      .eq('tx_hash', data.txHash)
      .single();

    if (existing) {
      console.log('트랜잭션이 이미 저장되어 있습니다:', data.txHash);
      return;
    }

    const { error } = await supabase.from('transactions').insert({
      tx_hash: data.txHash,
      from_address: data.from.toLowerCase(), // 소문자로 정규화
      to_address: data.to.toLowerCase(),
      amount: data.amount,
      memo: data.memo,
      network: data.network,
    });

    if (error) {
      // 중복 키 에러는 무시
      if (error.code === '23505') {
        console.log('트랜잭션이 이미 저장되어 있습니다.');
        return;
      }
      console.error('트랜잭션 저장 실패:', error);
      throw error;
    }
  } catch (error: any) {
    console.error('트랜잭션 저장 중 오류:', error);
    // 저장 실패해도 계속 진행 (온체인 트랜잭션은 이미 완료됨)
    throw error;
  }
}

export async function getTransactions(address: string): Promise<any[]> {
  // Supabase가 설정되지 않은 경우 빈 배열 반환
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('Supabase가 설정되지 않았습니다. 거래 내역을 불러올 수 없습니다.');
    return [];
  }

  try {
    const normalizedAddress = address.toLowerCase();
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .or(`from_address.eq.${normalizedAddress},to_address.eq.${normalizedAddress}`)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('거래 내역 조회 실패:', error);
      throw error;
    }

    return (
      data?.map((tx) => ({
        id: tx.id,
        txHash: tx.tx_hash,
        from: tx.from_address,
        to: tx.to_address,
        amount: tx.amount,
        memo: tx.memo,
        network: tx.network,
        createdAt: tx.created_at,
      })) || []
    );
  } catch (error) {
    console.error('거래 내역 조회 중 오류:', error);
    // 에러 발생 시 빈 배열 반환 (사용자 경험 저하 방지)
    return [];
  }
}

