// Background Service Worker for Chrome Extension MV3

let offscreenCreating: Promise<void> | null = null;

// Offscreen document 생성
async function createOffscreenDocument() {
  // 이미 생성 중이면 대기
  if (offscreenCreating) {
    return offscreenCreating;
  }

  // 이미 존재하는지 확인
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT' as chrome.runtime.ContextType],
  });

  if (existingContexts.length > 0) {
    return;
  }

  // Offscreen document 생성
  offscreenCreating = chrome.offscreen.createDocument({
    url: 'offscreen/offscreen.html',
    reasons: ['BLOBS' as chrome.offscreen.Reason],
    justification: 'Access to window.ethereum for MetaMask connection',
  });

  await offscreenCreating;
  offscreenCreating = null;
}

// Offscreen document로 메시지 전송
async function sendMessageToOffscreen(message: any): Promise<any> {
  await createOffscreenDocument();
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  console.log('USDC Payment Extension installed');
});

// 메시지 처리
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);

  // 트랜잭션 알림 처리
  if (message.type === 'TRANSACTION_COMPLETE') {
    const txHash = message.txHash || '';
    const amount = message.amount || '0';
    chrome.notifications.create(
      {
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'USDC 송금 완료',
        message: `${parseFloat(amount).toFixed(2)} USDC 송금이 완료되었습니다.\n${txHash.slice(0, 10)}...`,
        buttons: [{ title: '확인' }],
      },
      (notificationId) => {
        chrome.notifications.onButtonClicked.addListener((id, buttonIndex) => {
          if (id === notificationId && buttonIndex === 0) {
            const network = message.network || 'base-sepolia';
            const baseUrl =
              network === 'base-sepolia'
                ? 'https://sepolia.basescan.org/tx/'
                : 'https://basescan.org/tx/';
            chrome.tabs.create({ url: baseUrl + txHash });
          }
        });
      }
    );
    sendResponse({ success: true });
    return true;
  }

  if (message.type === 'TRANSACTION_FAILED') {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'USDC 송금 실패',
      message: message.error || '트랜잭션이 실패했습니다.',
    });
    sendResponse({ success: true });
    return true;
  }

  if (message.type === 'TRANSACTION_PENDING') {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'USDC 송금 진행 중',
      message: `트랜잭션이 전송되었습니다.\n${message.txHash?.slice(0, 10) || ''}...`,
    });
    sendResponse({ success: true });
    return true;
  }

  // Offscreen document로 전달할 메시지들
  if (
    message.type === 'CHECK_METAMASK' ||
    message.type === 'CONNECT_WALLET' ||
    message.type === 'GET_ACCOUNTS' ||
    message.type === 'SIGN_TRANSACTION' ||
    message.type === 'SWITCH_NETWORK'
  ) {
    // Offscreen document로 전달
    sendMessageToOffscreen(message)
      .then((response) => {
        sendResponse(response);
      })
      .catch((error) => {
        console.error('Error sending message to offscreen:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // 비동기 응답
  }

  sendResponse({ success: false, error: 'Unknown message type' });
  return true;
});

