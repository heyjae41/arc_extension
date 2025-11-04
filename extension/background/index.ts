// Background Service Worker for Chrome Extension MV3

chrome.runtime.onInstalled.addListener(() => {
  console.log('USDC Payment Extension installed');
});

// 트랜잭션 알림 처리
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TRANSACTION_COMPLETE') {
    // 트랜잭션 완료 알림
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
        // 알림 클릭 시 블록 탐색기 열기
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
  } else if (message.type === 'TRANSACTION_FAILED') {
    // 트랜잭션 실패 알림
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'USDC 송금 실패',
      message: message.error || '트랜잭션이 실패했습니다.',
    });
  } else if (message.type === 'TRANSACTION_PENDING') {
    // 트랜잭션 대기 중 알림
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'USDC 송금 진행 중',
      message: `트랜잭션이 전송되었습니다.\n${message.txHash?.slice(0, 10) || ''}...`,
    });
  }
});

