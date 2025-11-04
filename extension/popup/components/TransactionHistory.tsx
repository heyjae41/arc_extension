import { useEffect, useState, useMemo } from 'react';
import { useWalletStore } from '@/store/walletStore';
import { getTransactions } from '@/api/transactions';
import { formatUSDC, formatTxHash } from '@/utils/transactionHelpers';
import './TransactionHistory.css';

interface Transaction {
  id: string;
  txHash: string;
  from: string;
  to: string;
  amount: string;
  memo: string | null;
  network: string;
  createdAt: string;
}

type FilterType = 'all' | 'sent' | 'received';
type SortType = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

function TransactionHistory() {
  const { address } = useWalletStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('date-desc');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (address) {
      loadTransactions();
      // 30초마다 자동 새로고침
      const interval = setInterval(() => {
        loadTransactions();
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [address]);

  const loadTransactions = async () => {
    if (!address) return;
    setIsLoading(true);
    setError(null);
    try {
      const txs = await getTransactions(address);
      setTransactions(txs);
    } catch (err: any) {
      setError(err.message || '거래 내역을 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // 필터링 및 정렬된 거래 내역
  const filteredAndSortedTransactions = useMemo(() => {
    let filtered = [...transactions];

    // 필터 적용
    if (filter === 'sent') {
      filtered = filtered.filter(
        (tx) => tx.from.toLowerCase() === address?.toLowerCase()
      );
    } else if (filter === 'received') {
      filtered = filtered.filter(
        (tx) => tx.to.toLowerCase() === address?.toLowerCase()
      );
    }

    // 검색어 필터
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (tx) =>
          tx.txHash.toLowerCase().includes(query) ||
          tx.from.toLowerCase().includes(query) ||
          tx.to.toLowerCase().includes(query) ||
          (tx.memo && tx.memo.toLowerCase().includes(query))
      );
    }

    // 정렬 적용
    filtered.sort((a, b) => {
      switch (sort) {
        case 'date-desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'date-asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'amount-desc':
          return parseFloat(b.amount) - parseFloat(a.amount);
        case 'amount-asc':
          return parseFloat(a.amount) - parseFloat(b.amount);
        default:
          return 0;
      }
    });

    return filtered;
  }, [transactions, filter, sort, searchQuery, address]);

  const openExplorer = (txHash: string, network: string) => {
    const baseUrl =
      network === 'base-sepolia'
        ? 'https://sepolia.basescan.org/tx/'
        : 'https://basescan.org/tx/';
    window.open(baseUrl + txHash, '_blank');
  };

  return (
    <div className="transaction-history">
      <div className="history-header">
        <h3>거래 내역</h3>
        <button onClick={loadTransactions} className="refresh-button">
          새로고침
        </button>
      </div>

      {/* 검색 및 필터 */}
      <div className="history-filters">
        <input
          type="text"
          placeholder="주소, 해시, 메모 검색..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
        <div className="filter-buttons">
          <button
            className={`filter-button ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            전체
          </button>
          <button
            className={`filter-button ${filter === 'sent' ? 'active' : ''}`}
            onClick={() => setFilter('sent')}
          >
            송금
          </button>
          <button
            className={`filter-button ${filter === 'received' ? 'active' : ''}`}
            onClick={() => setFilter('received')}
          >
            수신
          </button>
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortType)}
          className="sort-select"
        >
          <option value="date-desc">최신순</option>
          <option value="date-asc">오래된순</option>
          <option value="amount-desc">금액 높은순</option>
          <option value="amount-asc">금액 낮은순</option>
        </select>
      </div>

      {isLoading && (
        <div className="loading">거래 내역을 불러오는 중...</div>
      )}
      {error && <div className="error-message">{error}</div>}
      {!isLoading && !error && transactions.length === 0 && (
        <div className="empty-state">거래 내역이 없습니다.</div>
      )}
      {!isLoading &&
        !error &&
        transactions.length > 0 &&
        filteredAndSortedTransactions.length === 0 && (
          <div className="empty-state">검색 결과가 없습니다.</div>
        )}
      {!isLoading && !error && filteredAndSortedTransactions.length > 0 && (
        <div className="transaction-list">
          {filteredAndSortedTransactions.map((tx) => (
            <div key={tx.id} className="transaction-item">
              <div className="transaction-main">
                <div className="transaction-type">
                  {tx.from.toLowerCase() === address?.toLowerCase()
                    ? '송금'
                    : '수신'}
                </div>
                <div
                  className={`transaction-amount ${
                    tx.from.toLowerCase() === address?.toLowerCase()
                      ? 'sent'
                      : 'received'
                  }`}
                >
                  {tx.from.toLowerCase() === address?.toLowerCase() ? '-' : '+'}
                  {formatUSDC(tx.amount)} USDC
                </div>
              </div>
              <div className="transaction-details">
                <div className="transaction-address">
                  {tx.from.toLowerCase() === address?.toLowerCase()
                    ? `To: ${formatAddress(tx.to)}`
                    : `From: ${formatAddress(tx.from)}`}
                </div>
                {tx.memo && (
                  <div className="transaction-memo">{tx.memo}</div>
                )}
                <div className="transaction-meta">
                  <span>{formatDate(tx.createdAt)}</span>
                  <div className="meta-actions">
                    <span className="tx-hash-short">{formatTxHash(tx.txHash)}</span>
                    <button
                      onClick={() => openExplorer(tx.txHash, tx.network)}
                      className="explorer-link"
                    >
                      탐색기
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TransactionHistory;

