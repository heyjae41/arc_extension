import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ethers } from 'ethers';
import {
  USDC_ADDRESS,
  USDC_ABI,
  BASE_SEPOLIA_RPC,
  BASE_SEPOLIA_CHAIN_ID,
  ARC_TESTNET_RPC,
  ARC_TESTNET_CHAIN_ID,
} from '@/config/constants';

interface WalletState {
  isConnected: boolean;
  address: string | null;
  balance: string;
  network: string;
  provider: ethers.BrowserProvider | null;
  signer: ethers.JsonRpcSigner | null;
  initialize: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => void;
  updateBalance: () => Promise<void>;
  switchNetwork: (networkId: string) => Promise<void>;
}

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      isConnected: false,
      address: null,
      balance: '0',
      network: 'base-sepolia',
      provider: null,
      signer: null,

      initialize: async () => {
        try {
          // 활성 탭에서 계정 정보 가져오기
          const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
          if (!tabs[0]?.id) {
            console.log('No active tab found');
            return;
          }

          const response = await chrome.tabs.sendMessage(tabs[0].id, { 
            type: 'GET_ACCOUNTS' 
          });
          
          if (response.success && response.accounts && response.accounts.length > 0) {
            const address = response.accounts[0];
            const chainId = response.chainId;
            
            // 체인 ID를 기반으로 네트워크 이름 결정
            const networkName =
              chainId === BASE_SEPOLIA_CHAIN_ID ||
              chainId === BASE_SEPOLIA_CHAIN_ID.slice(2)
                ? 'base-sepolia'
                : chainId === ARC_TESTNET_CHAIN_ID ||
                  chainId === ARC_TESTNET_CHAIN_ID.slice(2)
                ? 'arc-testnet'
                : 'base-sepolia'; // 기본값

            // RPC Provider 설정 (읽기 전용)
            const rpcUrl = networkName === 'base-sepolia' 
              ? BASE_SEPOLIA_RPC 
              : ARC_TESTNET_RPC;
            
            const provider = new ethers.JsonRpcProvider(rpcUrl);
            
            set({
              provider,
              signer: null, // Popup에서는 signer 사용 불가
              address,
              isConnected: true,
              network: networkName,
            });
            
            await get().updateBalance();
          }
        } catch (error) {
          console.log('Initialize: No existing connection or tab not ready');
        }
      },

      connect: async () => {
        try {
          // 활성 탭 가져오기
          const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
          if (!tabs[0]?.id) {
            throw new Error('활성 탭을 찾을 수 없습니다. 웹 페이지를 열고 다시 시도해주세요.');
          }

          // Content script로 메시지 전송하여 MetaMask 연결
          const response = await chrome.tabs.sendMessage(tabs[0].id, { 
            type: 'REQUEST_ACCOUNTS' 
          });
          
          if (!response.success) {
            throw new Error(response.error || '지갑 연결에 실패했습니다.');
          }

          const address = response.accounts[0];
          const chainId = response.chainId;

          // 체인 ID를 기반으로 네트워크 이름 결정
          const networkName =
            chainId === BASE_SEPOLIA_CHAIN_ID ||
            chainId === BASE_SEPOLIA_CHAIN_ID.slice(2)
              ? 'base-sepolia'
              : chainId === ARC_TESTNET_CHAIN_ID ||
                chainId === ARC_TESTNET_CHAIN_ID.slice(2)
              ? 'arc-testnet'
              : 'base-sepolia'; // 기본값

          // RPC Provider 설정 (읽기 전용)
          const rpcUrl = networkName === 'base-sepolia' 
            ? BASE_SEPOLIA_RPC 
            : ARC_TESTNET_RPC;
          
          const provider = new ethers.JsonRpcProvider(rpcUrl);
          
          set({
            provider,
            signer: null, // Popup에서는 signer 사용 불가
            address,
            isConnected: true,
            network: networkName,
          });

          await get().updateBalance();
        } catch (error: any) {
          console.error('Connect error:', error);
          throw error;
        }
      },

      disconnect: () => {
        set({
          isConnected: false,
          address: null,
          balance: '0',
          provider: null,
          signer: null,
        });
      },

      updateBalance: async () => {
        const { provider, address, network } = get();
        if (!provider || !address) return;

        try {
          // 네트워크에 맞는 USDC 주소 확인
          const usdcAddress = USDC_ADDRESS[network];
          if (!usdcAddress) {
            console.warn(`네트워크 ${network}에 대한 USDC 주소가 없습니다.`);
            set({ balance: '0' });
            return;
          }

          const usdcContract = new ethers.Contract(
            usdcAddress,
            USDC_ABI,
            provider
          );
          const balance = await usdcContract.balanceOf(address);
          const formattedBalance = ethers.formatUnits(balance, 6); // USDC는 6 decimals
          set({ balance: formattedBalance });
        } catch (error) {
          console.error('잔액 조회 실패:', error);
          // 에러 발생 시 잔액을 0으로 설정하지 않고 이전 값 유지
        }
      },

      switchNetwork: async (networkId: string) => {
        const { isConnected } = get();
        if (!isConnected) {
          throw new Error('지갑이 연결되지 않았습니다.');
        }

        try {
          const isSepolia = networkId === BASE_SEPOLIA_CHAIN_ID;
          const isArcTestnet = networkId === ARC_TESTNET_CHAIN_ID;
          
          // 활성 탭 가져오기
          const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
          if (!tabs[0]?.id) {
            throw new Error('활성 탭을 찾을 수 없습니다.');
          }
          
          // 네트워크 파라미터 결정
          let networkParams;
          let networkName;
          let rpcUrl;

          if (isSepolia) {
            networkName = 'base-sepolia';
            rpcUrl = BASE_SEPOLIA_RPC;
            networkParams = {
              chainId: networkId,
              chainName: 'Base Sepolia',
              rpcUrls: [BASE_SEPOLIA_RPC],
              nativeCurrency: {
                name: 'ETH',
                symbol: 'ETH',
                decimals: 18,
              },
              blockExplorerUrls: ['https://sepolia.basescan.org'],
            };
          } else if (isArcTestnet) {
            networkName = 'arc-testnet';
            rpcUrl = ARC_TESTNET_RPC;
            networkParams = {
              chainId: networkId,
              chainName: 'Arc Testnet',
              rpcUrls: [ARC_TESTNET_RPC],
              nativeCurrency: {
                name: 'ETH',
                symbol: 'ETH',
                decimals: 18,
              },
              blockExplorerUrls: ['https://testnet.arcscan.app'],
            };
          } else {
            throw new Error('지원하지 않는 네트워크입니다.');
          }
          
          // Content script를 통해 네트워크 전환
          const response = await chrome.tabs.sendMessage(tabs[0].id, {
            type: 'SWITCH_NETWORK',
            chainId: networkId,
            networkParams,
          });

          if (!response.success) {
            throw new Error(response.error || '네트워크 전환에 실패했습니다.');
          }

          // RPC Provider 업데이트
          const provider = new ethers.JsonRpcProvider(rpcUrl);
          
          set({ network: networkName, provider });

          // 잔액 업데이트
          await get().updateBalance();
        } catch (error: any) {
          console.error('Switch network error:', error);
          throw error;
        }
      },
    }),
    {
      name: 'usdc-wallet-storage',
      partialize: (state) => ({
        address: state.address,
        network: state.network,
      }),
    }
  )
);

