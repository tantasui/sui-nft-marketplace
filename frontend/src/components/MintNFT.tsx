import { useState } from 'react';
import { useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { PACKAGE_ID, REGISTRY_ID, ESCROW_ID } from '../config/constants';

interface MintNFTProps {
  onClose: () => void;
}

const XIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export function MintNFT({ onClose }: MintNFTProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error' | ''; message: string }>({ type: '', message: '' });
  const [digest, setDigest] = useState('');

  const { mutate: signAndExecuteTransaction } = useSignAndExecuteTransaction();
  const client = useSuiClient();

  const handleImageUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    setUrl(newUrl);
    if (newUrl) {
      setImagePreview(newUrl);
    }
  };

  const handleMint = async () => {
    if (!name || !description || !url) {
      setStatus({ type: 'error', message: 'Please fill in all fields' });
      return;
    }

    setStatus({ type: '', message: 'Building transaction...' });

    try {
      const tx = new Transaction();

      tx.moveCall({
        target: `${PACKAGE_ID}::marketplace::mint_nft`,
        arguments: [
          tx.object(REGISTRY_ID),
          tx.pure.string(name),
          tx.pure.string(description),
          tx.pure.string(url),
        ],
      });

      setStatus({ type: '', message: 'Please sign the transaction in your wallet...' });

      signAndExecuteTransaction(
        {
          transaction: tx,
          chain: 'sui:testnet',
        },
        {
          onSuccess: async (result) => {
            console.log('Transaction successful:', result);
            setStatus({ type: 'success', message: 'NFT minted successfully!' });
            setDigest(result.digest);

            await client.waitForTransaction({
              digest: result.digest,
            });

            setName('');
            setDescription('');
            setUrl('');
            setImagePreview('');

            setTimeout(() => {
              setStatus({ type: '', message: '' });
              setDigest('');
              onClose();
            }, 3000);
          },
          onError: (error: any) => {
            console.error('Transaction failed:', error);
            setStatus({ type: 'error', message: error.message || 'Transaction failed' });
          },
        }
      );
    } catch (error: any) {
      console.error('Error building transaction:', error);
      setStatus({ type: 'error', message: error.message || 'Error building transaction' });
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create New NFT</h2>
          <button className="modal-close" onClick={onClose}>
            <XIcon />
          </button>
        </div>

        <div className="modal-body">
          <div className="form">
            <div className="form-group">
              <label>NFT Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter NFT name"
                maxLength={50}
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your NFT..."
                rows={4}
                maxLength={200}
              />
            </div>

            <div className="form-group">
              <label>Image URL</label>
              <input
                type="url"
                value={url}
                onChange={handleImageUrlChange}
                placeholder="https://example.com/image.png"
              />
            </div>

            {imagePreview && (
              <div className="image-preview">
                <img src={imagePreview} alt="Preview" onError={(e) => (e.currentTarget.style.display = 'none')} />
                <button className="image-remove" onClick={() => { setImagePreview(''); setUrl(''); }}>
                  Remove
                </button>
              </div>
            )}

            {!imagePreview && (
              <div className="image-upload-zone" onClick={() => document.querySelector<HTMLInputElement>('input[type="url"]')?.focus()}>
                <p style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>Image Preview</p>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Enter an image URL above</p>
              </div>
            )}

            {status.type === 'success' && (
              <div className="success-message">
                <CheckIcon />
                {status.message}
              </div>
            )}

            {status.type === 'error' && (
              <div className="error-message">{status.message}</div>
            )}

            {digest && (
              <div style={{ textAlign: 'center', marginTop: '16px' }}>
                <a
                  href={`https://suiexplorer.com/txblock/${digest}?network=testnet`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="view-link"
                  style={{ fontSize: '13px' }}
                >
                  View Transaction: {digest.slice(0, 8)}...{digest.slice(-6)}
                </a>
              </div>
            )}

            <button
              onClick={handleMint}
              className="btn btn-primary"
              disabled={!name || !description || !url || status.type === 'success'}
              style={{ marginTop: '8px' }}
            >
              {status.message.includes('sign') ? 'Waiting for signature...' : 'Mint NFT'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
