import { useEffect, useState } from 'react';
import { useWalletStore } from '@/store/walletStore';
import NetworkSwitch from './NetworkSwitch';
import BalanceDisplay from './BalanceDisplay';
import SendUSDC from './SendUSDC';
import TransactionHistory from './TransactionHistory';
import './WalletDashboard.css';

function WalletDashboard() {
  const { address, disconnect } = useWalletStore();
  const [activeTab, setActiveTab] = useState<'send' | 'history'>('send');

  const formatAddress = (addr: string | null) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div className="wallet-dashboard">
      <div className="wallet-header">
        <div className="wallet-info">
          <div className="wallet-address">{formatAddress(address)}</div>
        </div>
        <button onClick={disconnect} className="disconnect-button">
          연결 해제
        </button>
      </div>

      <BalanceDisplay />
      <NetworkSwitch />

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'send' ? 'active' : ''}`}
          onClick={() => setActiveTab('send')}
        >
          송금
        </button>
        <button
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          거래 내역
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'send' ? <SendUSDC /> : <TransactionHistory />}
      </div>
    </div>
  );
}

export default WalletDashboard;

