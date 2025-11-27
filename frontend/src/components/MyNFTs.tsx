import { useState, useEffect, useCallback } from 'react';
import { useSignAndExecuteTransaction, useSuiClient, useCurrentAccount } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, REGISTRY_ID, ESCROW_ID } from '../config/constants';
import { Toast } from './Toast';

interface NFT {
  data?: {
    objectId: string;
    type?: string;
    content?: {
      fields?: {
        name?: string;
        description?: string;
        url?: string;
        owner?: string;
      };
    };
  };
}

export function MyNFTs() {
  const [nfts, setNfts] = useState<NFT[]>([]);
  const [loading, setLoading] = useState(true);
  const [listingPrice, setListingPrice] = useState<{ [key: string]: string }>({});
  const [listingNftId, setListingNftId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();
  const client = useSuiClient();
  const account = useCurrentAccount();

  const fetchMyNFTs = useCallback(async () => {
    if (!account) return;

    setLoading(true);
    try {
      // Get all objects owned by the user
      const objects = await client.getOwnedObjects({
        owner: account.address,
        options: {
          showContent: true,
          showType: true,
        },
      });

      // Filter for NFT objects from our package
      const nftObjects = objects.data.filter((obj) => {
        const type = obj.data?.type;
        return type?.includes(`${PACKAGE_ID}::marketplace::NFT`);
      });

      setNfts(nftObjects);
    } catch (err: any) {
      console.error('Error fetching NFTs:', err);
    } finally {
      setLoading(false);
    }
  }, [account, client]);

  useEffect(() => {
    if (account) {
      fetchMyNFTs();
    } else {
      setLoading(false);
      setNfts([]);
    }
  }, [account, fetchMyNFTs]);

  const handleList = async (nftId: string) => {
    const priceStr = listingPrice[nftId];
    if (!priceStr || parseFloat(priceStr) <= 0) {
      setToast({ message: 'Please enter a valid price', type: 'error' });
      return;
    }

    setListingNftId(nftId);

    try {
      // Convert SUI to MIST (1 SUI = 1,000,000,000 MIST)
      const priceInMist = Math.floor(parseFloat(priceStr) * 1e9);

      const tx = new Transaction();

      // Call list_nft function with escrow
      tx.moveCall({
        target: `${PACKAGE_ID}::marketplace::list_nft`,
        arguments: [tx.object(REGISTRY_ID), tx.object(ESCROW_ID), tx.object(nftId), tx.pure.u64(priceInMist)],
      });

      signAndExecuteTransaction(
        {
          transaction: tx,
          chain: 'sui:testnet',
        },
        {
          onSuccess: async (result) => {
            console.log('Listing successful:', result);
            setToast({ message: `NFT listed successfully for ${priceStr} SUI!`, type: 'success' });

            // Wait for transaction to be indexed
            await client.waitForTransaction({
              digest: result.digest,
            });

            // Refresh NFTs
            await fetchMyNFTs();
            setListingNftId(null);
            setListingPrice((prev) => ({ ...prev, [nftId]: '' }));
          },
          onError: (error) => {
            console.error('Listing failed:', error);
            setToast({ message: `Listing failed: ${error.message}`, type: 'error' });
            setListingNftId(null);
          },
        }
      );
    } catch (err: any) {
      console.error('Error listing NFT:', err);
      setToast({ message: `Error: ${err.message}`, type: 'error' });
      setListingNftId(null);
    }
  };

  if (loading) {
    return <div className="loading">Loading your NFTs...</div>;
  }

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="my-nfts">
        <h2 className="section-title">My Collection</h2>

      {nfts.length === 0 ? (
        <div className="empty-state">
          <p>You don't own any NFTs yet</p>
          <p className="hint">Go to the "Mint NFT" tab to create your first NFT!</p>
        </div>
      ) : (
        <div className="nfts-grid">
          {nfts.map((nft) => {
            const fields = nft.data?.content?.fields;
            const nftId = nft.data?.objectId;
            
            if (!nftId) return null;

            return (
              <div key={nftId} className="nft-card">
                {fields?.url ? (
                  <div className="nft-image">
                    <img src={fields.url} alt={fields.name || 'NFT'} />
                  </div>
                ) : (
                  <div className="nft-image" style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    color: 'var(--text-muted)',
                    fontSize: '14px'
                  }}>
                    No Image
                  </div>
                )}

                <div className="nft-header">
                  <h3>{fields?.name || 'Unnamed NFT'}</h3>
                </div>

                {fields?.description && (
                  <div style={{ padding: '0 var(--spacing-lg)', marginBottom: 'var(--spacing-md)' }}>
                    <p style={{ 
                      fontSize: '13px', 
                      color: 'var(--text-muted)', 
                      lineHeight: '1.5',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {fields.description}
                    </p>
                  </div>
                )}

                <div className="nft-info">
                  <div className="info-row">
                    <span className="label">Token ID:</span>
                    <span 
                      className="value" 
                      style={{ cursor: 'pointer', fontFamily: 'monospace', fontSize: '12px' }}
                      onClick={() => {
                        navigator.clipboard.writeText(nftId);
                      }}
                      title="Click to copy"
                    >
                      {nftId.slice(0, 6)}...{nftId.slice(-4)}
                    </span>
                  </div>
                </div>

                <div className="list-section">
                  <div className="price-input-group">
                    <input
                      type="number"
                      placeholder="Price in SUI"
                      value={listingPrice[nftId] || ''}
                      onChange={(e) =>
                        setListingPrice((prev) => ({
                          ...prev,
                          [nftId]: e.target.value,
                        }))
                      }
                      step="0.1"
                      min="0.01"
                    />
                    <span className="currency">SUI</span>
                  </div>

                  <button
                    onClick={() => handleList(nftId)}
                    className="btn btn-primary"
                    disabled={listingNftId === nftId || !listingPrice[nftId]}
                  >
                    {listingNftId === nftId ? 'Listing...' : 'List for Sale'}
                  </button>
                </div>

                <a
                  href={`https://suiexplorer.com/object/${nftId}?network=testnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="view-link"
                  style={{ fontSize: '13px', textAlign: 'center', marginTop: 'var(--spacing-sm)' }}
                >
                  View on Explorer
                </a>
              </div>
            );
          })}
        </div>
      )}

      <button onClick={fetchMyNFTs} className="btn btn-secondary refresh-btn">
        Refresh NFTs
      </button>
      </div>
    </>
  );
}
