import { useState } from 'react';
import { useWalletStore } from '@/store/walletStore';
import { useTransactionStore } from '@/store/transactionStore';
import { ethers } from 'ethers';
import { USDC_ADDRESS, USDC_ABI, BASE_SEPOLIA_RPC, ARC_TESTNET_RPC } from '@/config/constants';
import { saveTransaction } from '@/api/transactions';
import './SendUSDC.css';

function SendUSDC() {
  const { address, signer, network, updateBalance, balance } = useWalletStore();
  const { addPendingTransaction, updateTransactionStatus } =
    useTransactionStore();
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // 잔액 확인
  const validateBalance = (amountToSend: string): boolean => {
    const balanceNum = parseFloat(balance);
    const amountNum = parseFloat(amountToSend);
    return balanceNum >= amountNum;
  };

  // 트랜잭션 저장 재시도 로직
  const saveTransactionWithRetry = async (
    data: Parameters<typeof saveTransaction>[0],
    maxRetries = 3
  ): Promise<void> => {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await saveTransaction(data);
        return;
      } catch (err) {
        if (i === maxRetries - 1) {
          console.error('트랜잭션 저장 실패 (최대 재시도 횟수 초과):', err);
        } else {
          // 재시도 전 대기
          await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
        }
      }
    }
  };

  const handleSend = async () => {
    if (!address) {
      setError('지갑이 연결되지 않았습니다.');
      return;
    }

    if (!recipient || !ethers.isAddress(recipient)) {
      setError('유효한 수신 주소를 입력해주세요.');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('유효한 금액을 입력해주세요.');
      return;
    }

    // 잔액 확인
    if (!validateBalance(amount)) {
      setError('잔액이 부족합니다.');
      return;
    }

    // 자신에게 송금 방지
    if (recipient.toLowerCase() === address.toLowerCase()) {
      setError('자신에게 송금할 수 없습니다.');
      return;
    }

    setIsSending(true);
    setError(null);
    setSuccess(null);
    setTxHash(null);
    setRetryCount(0);

    let transactionId: string | null = null;

    try {
      const usdcAddress = USDC_ADDRESS[network];
      if (!usdcAddress) {
        throw new Error('현재 네트워크에서 USDC를 사용할 수 없습니다.');
      }

      // USDC 컨트랙트 인터페이스 생성
      const usdcInterface = new ethers.Interface(USDC_ABI);
      
      // USDC는 6 decimals
      const amountInWei = ethers.parseUnits(amount, 6);

      // transfer 함수 호출 데이터 생성
      const data = usdcInterface.encodeFunctionData('transfer', [
        recipient,
        amountInWei,
      ]);

      // 활성 탭 가져오기
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tabs[0]?.id) {
        throw new Error('활성 탭을 찾을 수 없습니다.');
      }

      // Content script를 통해 트랜잭션 전송
      const response = await chrome.tabs.sendMessage(tabs[0].id, {
        type: 'SEND_TRANSACTION',
        transaction: {
          from: address,
          to: usdcAddress,
          data: data,
          value: '0x0',
        },
      });

      if (!response.success) {
        throw new Error(response.error || '트랜잭션 전송에 실패했습니다.');
      }

      const txHash = response.txHash;
      setTxHash(txHash);

      // 트랜잭션 상태 추적 시작
      transactionId = addPendingTransaction({
        txHash: txHash,
        status: 'pending',
        from: address,
        to: recipient,
        amount: amount,
        network: network,
      });

      // 백엔드에 트랜잭션 저장 (비동기, 실패해도 계속 진행)
      saveTransactionWithRetry({
        txHash: txHash,
        from: address,
        to: recipient,
        amount: amount,
        memo: memo || null,
        network: network,
      }).catch((err) => {
        console.error('백엔드 저장 실패 (무시):', err);
      });

      // 알림 전송
      try {
        chrome.runtime.sendMessage({
          type: 'TRANSACTION_PENDING',
          txHash: txHash,
          amount: amount,
        });
      } catch (err) {
        // 알림 실패는 무시
      }

      // 트랜잭션 확인 대기 (폴링 방식)
      let confirmed = false;
      let attempts = 0;
      const maxAttempts = 60; // 최대 60회 시도 (약 2분)

      while (!confirmed && attempts < maxAttempts) {
        attempts++;
        await new Promise((resolve) => setTimeout(resolve, 2000)); // 2초 대기

        try {
          // RPC를 통해 트랜잭션 receipt 확인
          const provider = new ethers.JsonRpcProvider(
            network === 'base-sepolia' ? BASE_SEPOLIA_RPC : ARC_TESTNET_RPC
          );
          const receipt = await provider.getTransactionReceipt(txHash);

          if (receipt) {
            if (receipt.status === 1) {
              // 성공
              confirmed = true;
              if (transactionId) {
                updateTransactionStatus(transactionId, 'confirmed');
              }

              // 백엔드 트랜잭션 상태 업데이트
              saveTransactionWithRetry({
                txHash: txHash,
                from: address,
                to: recipient,
                amount: amount,
                memo: memo || null,
                network: network,
              }).catch((err) => {
                console.error('백엔드 업데이트 실패 (무시):', err);
              });

              // 알림 전송
              try {
                chrome.runtime.sendMessage({
                  type: 'TRANSACTION_COMPLETE',
                  txHash: txHash,
                  amount: amount,
                  network: network,
                });
              } catch (err) {
                // 알림 실패는 무시
              }

              setSuccess(
                `송금 완료! 트랜잭션 해시: ${txHash.slice(0, 10)}...`
              );
              setRecipient('');
              setAmount('');
              setMemo('');
              await updateBalance();
            } else {
              // 실패
              if (transactionId) {
                updateTransactionStatus(transactionId, 'failed', '트랜잭션이 실패했습니다.');
              }
              throw new Error('트랜잭션이 실패했습니다.');
            }
          }
        } catch (pollError) {
          // 폴링 중 에러는 무시하고 계속 시도
          console.log('Polling attempt', attempts, '- waiting for confirmation');
        }
      }

      if (!confirmed) {
        // 타임아웃
        setSuccess(
          `트랜잭션이 전송되었습니다. 확인 중입니다...\n해시: ${txHash.slice(0, 10)}...`
        );
      }
    } catch (err: any) {
      console.error('송금 실패:', err);

      if (transactionId) {
        updateTransactionStatus(
          transactionId,
          'failed',
          err.message || '알 수 없는 오류'
        );
      }

      // 사용자 친화적인 에러 메시지
      let errorMessage = '송금에 실패했습니다.';
      if (err.code === 'ACTION_REJECTED' || err.code === 4001) {
        errorMessage = '트랜잭션이 취소되었습니다.';
      } else if (err.message && err.message.includes('User denied')) {
        errorMessage = '사용자가 트랜잭션을 거부했습니다.';
      } else if (err.reason) {
        errorMessage = err.reason;
      } else if (err.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      setTxHash(null);

      // 알림 전송
      try {
        chrome.runtime.sendMessage({
          type: 'TRANSACTION_FAILED',
          error: errorMessage,
        });
      } catch (notifErr) {
        // 알림 실패는 무시
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleRetry = () => {
    if (retryCount < 3) {
      setRetryCount(retryCount + 1);
      setError(null);
      handleSend();
    } else {
      setError('최대 재시도 횟수를 초과했습니다.');
    }
  };

  return (
    <div className="send-usdc">
      <h3>USDC 송금</h3>
      <div className="form-group">
        <label htmlFor="recipient">수신 주소</label>
        <input
          id="recipient"
          type="text"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="0x..."
          disabled={isSending}
        />
      </div>
      <div className="form-group">
        <label htmlFor="amount">금액 (USDC)</label>
        <input
          id="amount"
          type="number"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          disabled={isSending}
        />
      </div>
      <div className="form-group">
        <label htmlFor="memo">메모 (선택)</label>
        <input
          id="memo"
          type="text"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="거래 메모"
          disabled={isSending}
        />
      </div>
      {error && (
        <div className="error-message">
          {error}
          {retryCount < 3 && txHash && (
            <button onClick={handleRetry} className="retry-button">
              재시도
            </button>
          )}
        </div>
      )}
      {success && <div className="success-message">{success}</div>}
      {isSending && txHash && (
        <div className="tx-pending">
          <div className="tx-hash">트랜잭션 해시: {txHash.slice(0, 10)}...</div>
          <div className="tx-status">블록체인에 전송 중...</div>
        </div>
      )}
      <div className="balance-check">
        현재 잔액: {parseFloat(balance).toFixed(2)} USDC
        {amount && (
          <span className="balance-after">
            {' '}
            → {Math.max(0, parseFloat(balance) - parseFloat(amount)).toFixed(2)} USDC
          </span>
        )}
      </div>
      <button
        onClick={handleSend}
        disabled={isSending || !recipient || !amount || !validateBalance(amount)}
        className="send-button"
      >
        {isSending ? '송금 중...' : '송금하기'}
      </button>
    </div>
  );
}

export default SendUSDC;

