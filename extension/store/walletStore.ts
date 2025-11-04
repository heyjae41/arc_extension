import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ethers } from 'ethers';
import {
  USDC_ADDRESS,
  USDC_ABI,
  BASE_SEPOLIA_RPC,
  BASE_SEPOLIA_CHAIN_ID,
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
        if (typeof window.ethereum !== 'undefined') {
          const provider = new ethers.BrowserProvider(window.ethereum);
          const accounts = await provider.listAccounts();
          if (accounts.length > 0) {
            const signer = await provider.getSigner();
            const address = await signer.getAddress();
            const network = await provider.getNetwork();

            // 체인 ID를 기반으로 네트워크 이름 결정
            const chainId = network.chainId.toString(16);
            const networkName =
              chainId === BASE_SEPOLIA_CHAIN_ID.slice(2) ||
              chainId === BASE_SEPOLIA_CHAIN_ID
                ? 'base-sepolia'
                : chainId === '0x2105' || chainId === '8453'
                ? 'base'
                : 'base-sepolia'; // 기본값

            set({
              provider,
              signer,
              address,
              isConnected: true,
              network: networkName,
            });
            await get().updateBalance();
          }
        }
      },

      connect: async () => {
        // Chrome 확장 프로그램 팝업에서는 window.ethereum이 주입되지 않으므로
        // 활성 탭에 스크립트를 주입하여 MetaMask에 접근
        try {
          // chrome 객체를 명시적으로 참조하여 트리 쉐이킹 방지
          const chromeApi = (globalThis as any).chrome || (window as any).chrome;
          if (!chromeApi || !chromeApi.tabs || !chromeApi.scripting) {
            throw new Error('Chrome 확장 프로그램 API를 사용할 수 없습니다.');
          }

          const tabs = await chromeApi.tabs.query({ active: true, currentWindow: true });
          if (!tabs[0]?.id) {
            throw new Error('활성 탭을 찾을 수 없습니다.');
          }

          // 활성 탭에 스크립트 주입하여 window.ethereum 확인
          const results = await chromeApi.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: () => {
              return typeof window.ethereum !== 'undefined';
            },
          });

          if (!results[0]?.result) {
            throw new Error('MetaMask가 설치되어 있지 않습니다. 웹 페이지를 열고 다시 시도해주세요.');
          }

          // MetaMask 연결 요청
          await chromeApi.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: () => {
              if (window.ethereum) {
                return window.ethereum.request({ method: 'eth_requestAccounts' });
              }
              throw new Error('MetaMask를 찾을 수 없습니다.');
            },
          });

          // 계정 정보 가져오기
          const accountResults = await chromeApi.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: () => {
              if (window.ethereum) {
                return window.ethereum.request({ method: 'eth_accounts' });
              }
              return [];
            },
          });

          const accounts = accountResults[0]?.result || [];
          if (accounts.length === 0) {
            throw new Error('계정을 가져올 수 없습니다.');
          }

          // 체인 ID 가져오기
          const chainIdResults = await chromeApi.scripting.executeScript({
            target: { tabId: tabs[0].id },
            func: () => {
              if (window.ethereum) {
                return window.ethereum.request({ method: 'eth_chainId' });
              }
              return null;
            },
          });

          const chainId = chainIdResults[0]?.result || '0x14a34'; // Base Sepolia 기본값
          const address = accounts[0];

          // 체인 ID를 기반으로 네트워크 이름 결정
          const networkName =
            chainId === BASE_SEPOLIA_CHAIN_ID.slice(2) ||
            chainId === BASE_SEPOLIA_CHAIN_ID
              ? 'base-sepolia'
              : chainId === '0x2105' || chainId === '8453'
              ? 'base'
              : 'base-sepolia'; // 기본값

          // RPC Provider를 통해 잔액 조회를 위해 provider 설정
          // 팝업에서는 직접 provider를 사용할 수 없으므로, RPC 엔드포인트를 사용
          const rpcUrl = networkName === 'base-sepolia' 
            ? BASE_SEPOLIA_RPC 
            : 'https://mainnet.base.org';
          
          const provider = new ethers.JsonRpcProvider(rpcUrl);
          
          set({
            provider,
            signer: null, // 팝업에서는 직접 signer 사용 불가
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
        const { provider } = get();
        if (!provider || !window.ethereum) {
          throw new Error('지갑이 연결되지 않았습니다.');
        }

        try {
          // 네트워크 전환 시도
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: networkId }],
          });

          // 네트워크 이름 업데이트
          const networkName =
            networkId === BASE_SEPOLIA_CHAIN_ID ? 'base-sepolia' : 'base';
          set({ network: networkName });

          // 잔액 업데이트
          await get().updateBalance();
        } catch (error: any) {
          if (error.code === 4902) {
            // 네트워크가 추가되지 않은 경우
            const isSepolia = networkId === BASE_SEPOLIA_CHAIN_ID;
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [
                  {
                    chainId: networkId,
                    chainName: isSepolia ? 'Base Sepolia' : 'Base Mainnet',
                    rpcUrls: [
                      isSepolia ? BASE_SEPOLIA_RPC : 'https://mainnet.base.org',
                    ],
                    nativeCurrency: {
                      name: 'ETH',
                      symbol: 'ETH',
                      decimals: 18,
                    },
                    blockExplorerUrls: [
                      isSepolia
                        ? 'https://sepolia.basescan.org'
                        : 'https://basescan.org',
                    ],
                  },
                ],
              });

              // 네트워크 추가 후 다시 전환
              const networkName = isSepolia ? 'base-sepolia' : 'base';
              set({ network: networkName });
              await get().updateBalance();
            } catch (addError: any) {
              throw new Error(
                `네트워크 추가에 실패했습니다: ${addError.message || addError}`
              );
            }
          } else if (error.code === 4001) {
            // 사용자가 거부한 경우
            throw new Error('네트워크 전환이 취소되었습니다.');
          } else {
            throw error;
          }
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

