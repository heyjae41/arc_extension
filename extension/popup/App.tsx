import { useEffect } from 'react';
import { useWalletStore } from '@/store/walletStore';
import WalletConnect from './components/WalletConnect';
import WalletDashboard from './components/WalletDashboard';
import './App.css';

function App() {
  const { isConnected, initialize } = useWalletStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>USDC Payment</h1>
      </header>
      <main className="app-main">
        {isConnected ? <WalletDashboard /> : <WalletConnect />}
      </main>
    </div>
  );
}

export default App;

