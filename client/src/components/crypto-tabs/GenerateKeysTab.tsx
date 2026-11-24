import { useState } from 'react';
import { Download, Info, KeyRound } from 'lucide-react';
import {
    webCryptoService,
    type PublicKeyPacket,
    type PrivateKeyPacket,
} from '../../services/web-crypto.service';
import { apiCryptoService } from '../../services/api-crypto.service';
import { fileIoService } from '../../services/file-io.service';
import type { CryptoExecutionMode } from './ModeToggle';

interface GenerateKeysTabProps {
    mode: CryptoExecutionMode;
}

export function GenerateKeysTab({ mode }: GenerateKeysTabProps) {
    const [password, setPassword] = useState('');
    const [publicKeyPacket, setPublicKeyPacket] = useState<PublicKeyPacket | null>(null);
    const [privateKeyPacket, setPrivateKeyPacket] = useState<PrivateKeyPacket | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [warning, setWarning] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const validation = webCryptoService.validatePasswordStrength(password);

    const handleGenerate = async () => {
        setError(null);
        setWarning(null);

        if (!validation.isValid) {
            setError(
                'The password is not strong enough: it must be at least 8 characters long and include a capital letter, a number, and a special character'
            );
            return;
        }

        setLoading(true);
        try {
            if (mode === 'ZERO_KNOWLEDGE') {
                const res = await webCryptoService.generateKeyPair(password);
                setPublicKeyPacket(res.publicKeyPacket);
                setPrivateKeyPacket(res.privateKeyPacket);
            } else {
                const res = await apiCryptoService.generateKeyPair(password);
                setPublicKeyPacket(res.publicKeyPacket);
                setPrivateKeyPacket(res.privateKeyPacket);
                setWarning(res.warning);
            }
        } catch (err: any) {
            setError(err.message || 'Key Pair Generation Error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="tab-pane">
            <div className="form-group">
                <label>Private key password</label>
                <input
                    type="password"
                    placeholder="Enter a secure password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                {password.length > 0 && (
                    <div className="password-hints">
                        <span className={validation.hasMinLength ? 'ok' : ''}>✓ 8+ symbols</span>
                        <span className={validation.hasUppercase ? 'ok' : ''}>✓ One uppercase</span>
                        <span className={validation.hasNumber ? 'ok' : ''}>✓ One number</span>
                        <span className={validation.hasSpecialChar ? 'ok' : ''}>✓ Special character</span>
                    </div>
                )}
            </div>

            <div className="info-banner">
                <Info size={16} />
                <span>
          {mode === 'ZERO_KNOWLEDGE'
              ? 'We use WebCrypto API to generate your key pair locally.'
              : 'Keys will be generated on the server.'}
        </span>
            </div>

            {error && <div className="alert-error">{error}</div>}
            {warning && <div className="alert-warning">{warning}</div>}

            <button
                type="button"
                className="btn-dark-full"
                onClick={handleGenerate}
                disabled={loading}
            >
                <KeyRound size={16} />
                {loading ? 'Generating...' : 'Generate new key pair'}
            </button>

            <div className="results-section">
                <h4>Generation results</h4>
                {publicKeyPacket && (
                    <div className="fingerprint-badge">
                        SHA-256 Key Fingerprint: <code>{publicKeyPacket.fingerprint}</code>
                    </div>
                )}
                <div className="grid-two">
                    <div>
                        <label>Public Key (JSON Packet)</label>
                        <textarea
                            readOnly
                            rows={6}
                            placeholder="Public key"
                            value={publicKeyPacket ? JSON.stringify(publicKeyPacket, null, 2) : ''}
                        />
                        <button
                            type="button"
                            className="btn-secondary-full"
                            disabled={!publicKeyPacket}
                            onClick={() =>
                                publicKeyPacket && fileIoService.downloadJson('public_key.json', publicKeyPacket)
                            }
                        >
                            <Download size={15} /> Download
                        </button>
                    </div>

                    <div>
                        <label>Encrypted Private Key (JSON Packet)</label>
                        <textarea
                            readOnly
                            rows={6}
                            placeholder="Encrypted private key"
                            value={privateKeyPacket ? JSON.stringify(privateKeyPacket, null, 2) : ''}
                        />
                        <button
                            type="button"
                            className="btn-secondary-full"
                            disabled={!privateKeyPacket}
                            onClick={() =>
                                privateKeyPacket &&
                                fileIoService.downloadJson('private_key_encrypted.json', privateKeyPacket)
                            }
                        >
                            <Download size={15} /> Download
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}