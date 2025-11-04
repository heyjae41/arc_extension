import { useState } from 'react';
import { useWalletStore } from '@/store/walletStore';
import { BASE_SEPOLIA_CHAIN_ID, ARC_TESTNET_CHAIN_ID } from '@/config/constants';
import './NetworkSwitch.css';

function NetworkSwitch() {
  const { network, switchNetwork } = useWalletStore();
  const [isSwitching, setIsSwitching] = useState(false);

  const handleSwitch = async (targetNetwork: 'base-sepolia' | 'arc-testnet') => {
    if (network === targetNetwork) return;

    setIsSwitching(true);
    try {
      const chainId =
        targetNetwork === 'base-sepolia'
          ? BASE_SEPOLIA_CHAIN_ID
          : ARC_TESTNET_CHAIN_ID;
      await switchNetwork(chainId);
    } catch (error: any) {
      console.error('네트워크 전환 실패:', error);
      alert(`네트워크 전환에 실패했습니다: ${error.message || error}`);
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <div className="network-switch">
      <label className="network-label">네트워크</label>
      <div className="network-buttons">
        <button
          className={`network-button ${
            network === 'base-sepolia' ? 'active' : ''
          }`}
          onClick={() => handleSwitch('base-sepolia')}
          disabled={isSwitching}
        >
          Base Sepolia
        </button>
        <button
          className={`network-button ${network === 'arc-testnet' ? 'active' : ''}`}
          onClick={() => handleSwitch('arc-testnet')}
          disabled={isSwitching}
        >
          Arc Testnet
        </button>
      </div>
      {isSwitching && (
        <div className="switching-indicator">네트워크 전환 중...</div>
      )}
    </div>
  );
}

export default NetworkSwitch;

