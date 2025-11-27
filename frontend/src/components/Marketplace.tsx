import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit';
import { useState } from 'react';
import { MintNFT } from './MintNFT';
import { Listings } from './Listings';
import { Stats } from './Stats';
import { MyNFTs } from './MyNFTs';

// SVG Icons
const MarketplaceIcon = () => (
  <svg className="sidebar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const MintIcon = () => (
  <svg className="sidebar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="16" />
    <line x1="8" y1="12" x2="16" y2="12" />
  </svg>
);

const CollectionIcon = () => (
  <svg className="sidebar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
  </svg>
);

export function Marketplace() {
  const account = useCurrentAccount();
  const [activeTab, setActiveTab] = useState<'marketplace' | 'mint' | 'my-nfts'>('marketplace');
  const [showMintModal, setShowMintModal] = useState(false);

  const getInitials = (address: string) => {
    return address.slice(2, 4).toUpperCase();
  };

  return (
    <>
      <div className="wallet-section">
        {account && (
          <div className="account-info">
            <div className="account-avatar">{getInitials(account.address)}</div>
            <div>
              <div className="address">
                {account.address.slice(0, 6)}...{account.address.slice(-4)}
              </div>
            </div>
          </div>
        )}
        <ConnectButton />
      </div>

      <div className="sidebar">
        <nav className="sidebar-nav">
          <button
            className={`sidebar-tab ${activeTab === 'marketplace' ? 'active' : ''}`}
            onClick={() => setActiveTab('marketplace')}
          >
            <MarketplaceIcon />
            <span>Marketplace</span>
          </button>
          <button
            className={`sidebar-tab ${activeTab === 'mint' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('mint');
              setShowMintModal(true);
            }}
          >
            <MintIcon />
            <span>Create NFT</span>
          </button>
          <button
            className={`sidebar-tab ${activeTab === 'my-nfts' ? 'active' : ''}`}
            onClick={() => setActiveTab('my-nfts')}
          >
            <CollectionIcon />
            <span>My Collection</span>
          </button>
        </nav>
      </div>

      <div className="marketplace">
        {!account && (
          <div className="connect-prompt">
            <h2>Welcome</h2>
            <p>Connect your wallet to start using the NFT marketplace</p>
          </div>
        )}

        {account && (
          <>
            <Stats />

            <div className="tab-content">
              {activeTab === 'marketplace' && <Listings />}
              {activeTab === 'my-nfts' && <MyNFTs />}
            </div>
          </>
        )}
      </div>

      {showMintModal && (
        <MintNFT
          onClose={() => {
            setShowMintModal(false);
            setActiveTab('marketplace');
          }}
        />
      )}
    </>
  );
}
