import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

function Options() {
  return (
    <div style={{ padding: '20px', maxWidth: '600px' }}>
      <h1>USDC Payment Extension 설정</h1>
      <p>설정 페이지 (향후 확장 예정)</p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Options />
  </React.StrictMode>
);

