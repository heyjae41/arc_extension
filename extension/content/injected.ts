// Injected script - 실제 페이지 컨텍스트에서 실행됨
// 이 스크립트는 window.ethereum에 직접 접근 가능

console.log('Injected script loaded, window.ethereum:', typeof window.ethereum);

// Content script와 통신하기 위한 이벤트 리스너
window.addEventListener('message', async (event) => {
  // 우리가 보낸 메시지만 처리
  if (event.source !== window || !event.data.type || event.data.source !== 'usdc-extension-content') {
    return;
  }

  const message = event.data;
  console.log('Injected script received:', message);

  try {
    let response: any = { success: false };

    switch (message.action) {
      case 'CHECK_ETHEREUM':
        response = {
          success: true,
          hasEthereum: typeof window.ethereum !== 'undefined',
        };
        break;

      case 'REQUEST_ACCOUNTS':
        if (typeof window.ethereum === 'undefined') {
          response = {
            success: false,
            error: 'MetaMask가 설치되어 있지 않습니다.',
          };
        } else {
          const accounts = await window.ethereum.request({
            method: 'eth_requestAccounts',
          });
          const chainId = await window.ethereum.request({
            method: 'eth_chainId',
          });
          response = {
            success: true,
            accounts,
            chainId,
          };
        }
        break;

      case 'GET_ACCOUNTS':
        if (typeof window.ethereum === 'undefined') {
          response = {
            success: false,
            error: 'MetaMask가 설치되어 있지 않습니다.',
          };
        } else {
          const accounts = await window.ethereum.request({
            method: 'eth_accounts',
          });
          const chainId = await window.ethereum.request({
            method: 'eth_chainId',
          });
          response = {
            success: true,
            accounts,
            chainId,
          };
        }
        break;

      case 'SEND_TRANSACTION':
        if (typeof window.ethereum === 'undefined') {
          response = {
            success: false,
            error: 'MetaMask가 설치되어 있지 않습니다.',
          };
        } else {
          const txHash = await window.ethereum.request({
            method: 'eth_sendTransaction',
            params: [message.transaction],
          });
          response = {
            success: true,
            txHash,
          };
        }
        break;

      case 'SWITCH_NETWORK':
        if (typeof window.ethereum === 'undefined') {
          response = {
            success: false,
            error: 'MetaMask가 설치되어 있지 않습니다.',
          };
        } else {
          try {
            await window.ethereum.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: message.chainId }],
            });
            response = { success: true };
          } catch (error: any) {
            if (error.code === 4902) {
              try {
                await window.ethereum.request({
                  method: 'wallet_addEthereumChain',
                  params: [message.networkParams],
                });
                response = { success: true };
              } catch (addError: any) {
                response = { success: false, error: addError.message };
              }
            } else {
              response = { success: false, error: error.message };
            }
          }
        }
        break;

      default:
        response = { success: false, error: 'Unknown action' };
    }

    // Content script로 응답 전송
    window.postMessage(
      {
        type: 'FROM_INJECTED',
        source: 'usdc-extension-injected',
        messageId: message.messageId,
        response,
      },
      '*'
    );
  } catch (error: any) {
    console.error('Injected script error:', error);
    window.postMessage(
      {
        type: 'FROM_INJECTED',
        source: 'usdc-extension-injected',
        messageId: message.messageId,
        response: {
          success: false,
          error: error.message || String(error),
        },
      },
      '*'
    );
  }
});

// 준비 완료 알림
window.postMessage(
  {
    type: 'INJECTED_READY',
    source: 'usdc-extension-injected',
  },
  '*'
);

