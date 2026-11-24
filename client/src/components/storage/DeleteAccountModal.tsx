import { useState, FormEvent } from 'react';
import { X, AlertTriangle } from 'lucide-react';

interface DeleteAccountModalProps {
    onClose: () => void;
    onConfirm: (password: string) => Promise<void>;
}

export function DeleteAccountModal({ onClose, onConfirm }: DeleteAccountModalProps) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!password) {
            setError('Enter your password to confirm the deletion of your account');
            return;
        }

        setLoading(true);
        try {
            await onConfirm(password);
        } catch (err: any) {
            setError(err.message || 'Incorrect confirmation password');
            setLoading(false);
        }
    };

    return (
        <div className="modal-backdrop" onClick={() => !loading && onClose()}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Deleting the account</h3>
                    <button
                        type="button"
                        className="btn-icon"
                        onClick={onClose}
                        disabled={loading}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="alert-error" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <AlertTriangle size={16} />
                    <span>
                        This action will permanently delete your account, all encrypted packets, and the audit log.
                    </span>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="delete-account-password">
                            Enter confirmation password
                        </label>
                        <input
                            id="delete-account-password"
                            type="password"
                            autoFocus
                            autoComplete="current-password"
                            required
                            placeholder="Your current password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                        />
                    </div>

                    {error && <div className="alert-error">{error}</div>}

                    <div className="grid-two">
                        <button
                            type="button"
                            className="btn-secondary-full"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-danger-full"
                            disabled={loading}
                        >
                            {loading ? 'Deleting...' : 'Delete'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}