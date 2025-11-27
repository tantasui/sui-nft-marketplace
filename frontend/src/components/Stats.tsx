import { useState, useEffect } from 'react';
import { BACKEND_URL } from '../config/constants';

interface MarketplaceStats {
  totalNftsMinted: number;
  totalNftsListed: number;
  totalSales: number;
  totalVolume: number;
}

// SVG Icons
const CubeIcon = () => (
  <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const TagIcon = () => (
  <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
    <line x1="7" y1="7" x2="7.01" y2="7" />
  </svg>
);

const DollarIcon = () => (
  <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

const ChartIcon = () => (
  <svg className="stat-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

export function Stats() {
  const [stats, setStats] = useState<MarketplaceStats>({
    totalNftsMinted: 0,
    totalNftsListed: 0,
    totalSales: 0,
    totalVolume: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/stats`);
      const data = await response.json();

      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="stats">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="stat-card" style={{ opacity: 0.5 }}>
            <div className="stat-content">
              <div className="stat-value">—</div>
              <div className="stat-label">Loading...</div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="stats">
      <div className="stat-card">
        <CubeIcon />
        <div className="stat-content">
          <div className="stat-value">{stats.totalNftsMinted}</div>
          <div className="stat-label">Total Minted</div>
        </div>
      </div>

      <div className="stat-card">
        <TagIcon />
        <div className="stat-content">
          <div className="stat-value">{stats.totalNftsListed}</div>
          <div className="stat-label">Currently Listed</div>
        </div>
      </div>

      <div className="stat-card">
        <DollarIcon />
        <div className="stat-content">
          <div className="stat-value">{stats.totalSales}</div>
          <div className="stat-label">Total Sales</div>
        </div>
      </div>

      <div className="stat-card">
        <ChartIcon />
        <div className="stat-content">
          <div className="stat-value">{(stats.totalVolume / 1e9).toFixed(2)}</div>
          <div className="stat-label">Total Volume (SUI)</div>
        </div>
      </div>
    </div>
  );
}
