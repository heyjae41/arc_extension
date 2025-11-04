// Offscreen document for accessing window.ethereum
// Chrome MV3에서 popup은 window.ethereum에 접근할 수 없으므로
// offscreen document를 통해 MetaMask와 통신

import { ethers } from 'ethers';

console.log('Offscreen document loaded');

// window.ethereum이 주입될 때까지 대기하는 함수
function waitForEthereum(timeout = 3000): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window.ethereum !== 'undefined') {
      console.log('MetaMask already available');
      resolve(true);
      return;
    }

    let attempts = 0;
    const maxAttempts = timeout / 100;

    const interval = setInterval(() => {
      attempts++;
      if (typeof window.ethereum !== 'undefined') {
        console.log('MetaMask detected after', attempts * 100, 'ms');
        clearInterval(interval);
        resolve(true);
        return;
      }

      if (attempts >= maxAttempts) {
        console.log('MetaMask not found after', timeout, 'ms');
        clearInterval(interval);
        resolve(false);
      }
    }, 100);
  });
}

// Background script로부터 메시지 수신
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Offscreen received message:', message);

  (async () => {
    try {
      if (message.type === 'CHECK_METAMASK') {
        // MetaMask 설치 확인 (대기)
        const hasMetaMask = await waitForEthereum(2000);
        sendResponse({ success: true, hasMetaMask });
        return;
      }

      if (message.type === 'CONNECT_WALLET') {
        // MetaMask가 주입될 때까지 대기
        const hasMetaMask = await waitForEthereum(3000);
        
        if (!hasMetaMask) {
          sendResponse({ 
            success: false, 
            error: 'MetaMask가 설치되어 있지 않습니다. MetaMask를 설치하고 다시 시도해주세요.' 
          });
          return;
        }

        // MetaMask 연결 요청
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.send('eth_requestAccounts', []);
        
        if (accounts.length === 0) {
          sendResponse({ success: false, error: '계정을 가져올 수 없습니다.' });
          return;
        }

        // 체인 ID 가져오기
        const network = await provider.getNetwork();
        const chainId = '0x' + network.chainId.toString(16);
        
        sendResponse({ 
          success: true, 
          address: accounts[0],
          chainId: chainId
        });
        return;
      }

      if (message.type === 'GET_ACCOUNTS') {
        const hasMetaMask = await waitForEthereum(2000);
        
        if (!hasMetaMask) {
          sendResponse({ success: false, error: 'MetaMask가 설치되어 있지 않습니다.' });
          return;
        }

        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.send('eth_accounts', []);
        const network = await provider.getNetwork();
        const chainId = '0x' + network.chainId.toString(16);
        
        sendResponse({ 
          success: true, 
          accounts,
          chainId
        });
        return;
      }

      if (message.type === 'SIGN_TRANSACTION') {
        const hasMetaMask = await waitForEthereum(2000);
        
        if (!hasMetaMask) {
          sendResponse({ success: false, error: 'MetaMask가 설치되어 있지 않습니다.' });
          return;
        }

        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        
        // 트랜잭션 객체 구성
        const tx = {
          to: message.to,
          data: message.data,
          ...(message.value && { value: message.value }),
          ...(message.gasLimit && { gasLimit: message.gasLimit }),
        };

        // 트랜잭션 전송
        const txResponse = await signer.sendTransaction(tx);
        
        sendResponse({ 
          success: true, 
          txHash: txResponse.hash,
          txResponse: {
            hash: txResponse.hash,
            from: txResponse.from,
            to: txResponse.to,
          }
        });
        return;
      }

      if (message.type === 'SWITCH_NETWORK') {
        const hasMetaMask = await waitForEthereum(2000);
        
        if (!hasMetaMask) {
          sendResponse({ success: false, error: 'MetaMask가 설치되어 있지 않습니다.' });
          return;
        }

        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: message.chainId }],
          });
          sendResponse({ success: true });
        } catch (error: any) {
          if (error.code === 4902) {
            // 네트워크가 없으면 추가
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [message.networkParams],
              });
              sendResponse({ success: true });
            } catch (addError: any) {
              sendResponse({ success: false, error: addError.message });
            }
          } else {
            sendResponse({ success: false, error: error.message });
          }
        }
        return;
      }

      sendResponse({ success: false, error: 'Unknown message type' });
    } catch (error: any) {
      console.error('Offscreen error:', error);
      sendResponse({ success: false, error: error.message || String(error) });
    }
  })();

  // 비동기 응답을 위해 true 반환
  return true;
});

