import { useState } from 'react';
import { useWalletStore } from '@/store/walletStore';
import './WalletConnect.css';

function WalletConnect() {
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { connect } = useWalletStore();

  const handleConnect = async () => {
    setIsConnecting(true);
    setError(null);
    try {
      await connect();
    } catch (err: any) {
      setError(err.message || '지갑 연결에 실패했습니다.');
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="wallet-connect">
      <div className="wallet-connect-content">
        <div className="wallet-icon">🔐</div>
        <h2>지갑 연결</h2>
        <p>USDC 결제를 위해 지갑을 연결해주세요.</p>
        {error && <div className="error-message">{error}</div>}
        <button
          onClick={handleConnect}
          disabled={isConnecting}
          className="connect-button"
        >
          {isConnecting ? '연결 중...' : '지갑 연결'}
        </button>
        <p className="help-text">
          MetaMask 또는 호환되는 지갑이 필요합니다.
        </p>
      </div>
    </div>
  );
}

export default WalletConnect;

