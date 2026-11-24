import { useState, useEffect, useRef } from 'react';
import { X, Link2, Copy, Check } from 'lucide-react';
import { apiClient, type StoredPackageItem } from '../../services/api-client';

interface ShareLinkModalProps {
    pkg: StoredPackageItem;
    onClose: () => void;
    onUpdated: () => void;
}

export function ShareLinkModal({ pkg, onClose, onUpdated }: ShareLinkModalProps) {
    const [ttlHours, setTtlHours] = useState(24);
    const [shareUrl, setShareUrl] = useState<string | null>(
        pkg.share_token ? `${window.location.origin}/shared/${pkg.share_token}` : null
    );
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const copyTimeoutRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (copyTimeoutRef.current !== null) {
                window.clearTimeout(copyTimeoutRef.current);
            }
        };
    }, []);

    const handleGenerate = async () => {
        setError(null);
        setCopied(false);
        setLoading(true);
        try {
            const res = await apiClient.sharePackage(pkg.id, ttlHours);
            if (res.package.share_token) {
                setShareUrl(`${window.location.origin}/shared/${res.package.share_token}`);
                onUpdated();
            }
        } catch (err: any) {
            setError(err.message || 'Failed to generate a link');
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async () => {
        if (!shareUrl) return;
        setError(null);
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            if (copyTimeoutRef.current !== null) {
                window.clearTimeout(copyTimeoutRef.current);
            }
            copyTimeoutRef.current = window.setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch {
            setError('Failed to copy the link to the clipboard');
        }
    };

    return (
        <div className="modal-backdrop">
            <div className="modal-card">
                <div className="modal-header">
                    <h3>Temporary link: {pkg.file_name}</h3>
                    <button type="button" className="btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <div className="form-group">
                    <label>Link Lifetime</label>
                    <select
                        value={ttlHours}
                        onChange={(e) => setTtlHours(Number(e.target.value))}
                        disabled={loading}
                    >
                        <option value={1}>1 hour</option>
                        <option value={24}>24 hours</option>
                        <option value={72}>3 days</option>
                        <option value={168}>7 days</option>
                    </select>
                </div>

                {error && <div className="alert-error">{error}</div>}

                <button
                    type="button"
                    className="btn-dark-full"
                    onClick={handleGenerate}
                    disabled={loading}
                >
                    <Link2 size={15} /> {loading ? 'Generating...' : 'Generate link'}
                </button>

                {shareUrl && (
                    <>
                        <div className="share-url-box">
                            <input type="text" readOnly value={shareUrl} />
                            <button
                                type="button"
                                className="btn-primary-sm"
                                onClick={handleCopy}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                            >
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                Copy
                            </button>
                        </div>
                        {copied && (
                            <div className="alert-success" style={{ marginTop: '10px', marginBottom: 0 }}>
                                Copied!
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}