import { AlertTriangle, Shield } from 'lucide-react';

export type CryptoExecutionMode = 'ZERO_KNOWLEDGE' | 'SERVER_API';

interface ModeToggleProps {
    mode: CryptoExecutionMode;
    onChange: (mode: CryptoExecutionMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
    return (
        <div className="mode-toggle-wrapper">
            <div className="mode-toggle-bar">
                <span className="mode-label">Mode:</span>
                <div className="mode-buttons">
                    <button
                        type="button"
                        className={`mode-btn ${mode === 'ZERO_KNOWLEDGE' ? 'active-zk' : ''}`}
                        onClick={() => onChange('ZERO_KNOWLEDGE')}
                    >
                        <Shield size={14} />
                        Browser Zero-Knowledge (Web Crypto API)
                    </button>
                    <button
                        type="button"
                        className={`mode-btn ${mode === 'SERVER_API' ? 'active-api' : ''}`}
                        onClick={() => onChange('SERVER_API')}
                    >
                        <AlertTriangle size={14} />
                        Server REST API (Non-ZK Mode)
                    </button>
                </div>
            </div>

            {mode === 'SERVER_API' && (
                <div className="non-zk-banner">
                    <AlertTriangle size={18} />
                    <div>
                        <strong>Attention! This operation is NOT Zero-Knowledge.</strong>
                        Cryptographic operations are delegated to the server-side module <code>Crypto</code>. Data is not stored on the server, but is processed in the backend’s RAM.
                    </div>
                </div>
            )}
        </div>
    );
}