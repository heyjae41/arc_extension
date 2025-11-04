import { useEffect, useState } from 'react';
import { useWalletStore } from '@/store/walletStore';
import './BalanceDisplay.css';

function BalanceDisplay() {
  const { balance, updateBalance, address } = useWalletStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await updateBalance();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  useEffect(() => {
    if (address) {
      updateBalance();
    }
  }, [address, updateBalance]);

  return (
    <div className="balance-display">
      <div className="balance-header">
        <span className="balance-label">USDC 잔액</span>
        <button
          onClick={handleRefresh}
          className={`refresh-button ${isRefreshing ? 'refreshing' : ''}`}
          title="새로고침"
        >
          🔄
        </button>
      </div>
      <div className="balance-value">
        {parseFloat(balance).toLocaleString('ko-KR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
        <span className="balance-unit">USDC</span>
      </div>
    </div>
  );
}

export default BalanceDisplay;

