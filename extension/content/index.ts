// Content Script for Chrome Extension
// Content script는 isolated world에서 실행되므로
// 실제 페이지 컨텍스트에 스크립트를 주입해야 window.ethereum에 접근 가능

console.log('USDC Payment Extension content script loaded');

// Injected script를 페이지에 주입
function injectScript() {
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('content/injected.js');
  script.onload = () => {
    console.log('Injected script loaded');
    script.remove();
  };
  (document.head || document.documentElement).appendChild(script);
}

// 페이지가 준비되면 스크립트 주입
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectScript);
} else {
  injectScript();
}

// Injected script로부터의 응답을 저장
const pendingRequests = new Map<string, (response: any) => void>();

// Injected script로부터 메시지 수신
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  
  const data = event.data;
  
  if (data.source === 'usdc-extension-injected') {
    if (data.type === 'INJECTED_READY') {
      console.log('Injected script is ready');
      return;
    }
    
    if (data.type === 'FROM_INJECTED' && data.messageId) {
      const resolver = pendingRequests.get(data.messageId);
      if (resolver) {
        resolver(data.response);
        pendingRequests.delete(data.messageId);
      }
    }
  }
});

// Injected script에 메시지 전송하고 응답 대기
function sendToInjected(action: string, data: any = {}): Promise<any> {
  return new Promise((resolve) => {
    const messageId = `${Date.now()}-${Math.random()}`;
    
    pendingRequests.set(messageId, resolve);
    
    // 타임아웃 설정 (60초)
    setTimeout(() => {
      if (pendingRequests.has(messageId)) {
        pendingRequests.delete(messageId);
        resolve({ success: false, error: 'Timeout' });
      }
    }, 60000);
    
    window.postMessage(
      {
        type: 'TO_INJECTED',
        source: 'usdc-extension-content',
        messageId,
        action,
        ...data,
      },
      '*'
    );
  });
}

// Popup으로부터 메시지 수신
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Content script received message:', message);

  (async () => {
    try {
      let response: any;

      switch (message.type) {
        case 'CHECK_ETHEREUM':
          response = await sendToInjected('CHECK_ETHEREUM');
          break;

        case 'REQUEST_ACCOUNTS':
          response = await sendToInjected('REQUEST_ACCOUNTS');
          break;

        case 'GET_ACCOUNTS':
          response = await sendToInjected('GET_ACCOUNTS');
          break;

        case 'SEND_TRANSACTION':
          response = await sendToInjected('SEND_TRANSACTION', {
            transaction: message.transaction,
          });
          break;

        case 'SWITCH_NETWORK':
          response = await sendToInjected('SWITCH_NETWORK', {
            chainId: message.chainId,
            networkParams: message.networkParams,
          });
          break;

        default:
          response = { success: false, error: 'Unknown message type' };
      }

      console.log('Sending response:', response);
      sendResponse(response);
    } catch (error: any) {
      console.error('Content script error:', error);
      sendResponse({
        success: false,
        error: error.message || String(error),
      });
    }
  })();

  return true; // 비동기 응답
});

