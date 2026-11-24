import { useState, useEffect } from 'react';
import { Download, CloudUpload, Lock, Upload } from 'lucide-react';
import {
    webCryptoService,
    type EncryptedDataPacket,
} from '../../services/web-crypto.service';
import { apiCryptoService } from '../../services/api-crypto.service';
import { fileIoService } from '../../services/file-io.service';
import { apiClient } from '../../services/api-client';
import { useDropzone } from '../../hooks/useDropzone';
import type { CryptoExecutionMode } from './ModeToggle';

interface EncryptTabProps {
    mode: CryptoExecutionMode;
}

export function EncryptTab({ mode }: EncryptTabProps) {
    const [publicKeyInput, setPublicKeyInput] = useState('');
    const [plaintext, setPlaintext] = useState('');
    const [encryptedPacket, setEncryptedPacket] = useState<EncryptedDataPacket | null>(null);
    const [computedFingerprint, setComputedFingerprint] = useState<string | null>(null);
    const [fingerprintMismatch, setFingerprintMismatch] = useState(false);
    const [fileName, setFileName] = useState('Encrypted_message.json');
    const [ttlHours, setTtlHours] = useState<number>(0);
    const [error, setError] = useState<string | null>(null);
    const [warning, setWarning] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let cancelled = false;

        const verifyKeyFingerprint = async () => {
            if (!publicKeyInput.trim()) {
                setComputedFingerprint(null);
                setFingerprintMismatch(false);
                return;
            }
            try {
                const parsed = fileIoService.parsePublicKeyPacket(publicKeyInput);
                const fp = await webCryptoService.computeFingerprint(parsed.publicKey);
                if (!cancelled) {
                    setComputedFingerprint(fp);
                    setFingerprintMismatch(Boolean(parsed.fingerprint && parsed.fingerprint !== fp));
                }
            } catch {
                if (!cancelled) {
                    setComputedFingerprint(null);
                    setFingerprintMismatch(false);
                }
            }
        };

        verifyKeyFingerprint();
        return () => {
            cancelled = true;
        };
    }, [publicKeyInput]);

    const pubKeyDropzone = useDropzone((content) => {
        setPublicKeyInput(content);
        setError(null);
    });

    const handleEncrypt = async () => {
        setError(null);
        setWarning(null);
        setSuccessMsg(null);

        if (!publicKeyInput.trim() || !plaintext.trim()) {
            setError('Specify the recipient\'s public key and the plaintext to be encrypted');
            return;
        }

        if (fingerprintMismatch) {
            setError('The fingerprint in the packet does not match the actual public key.');
            return;
        }

        setLoading(true);
        try {
            const parsedPublicKey = fileIoService.parsePublicKeyPacket(publicKeyInput);

            if (mode === 'ZERO_KNOWLEDGE') {
                const packet = await webCryptoService.encryptText(parsedPublicKey, plaintext);
                setEncryptedPacket(packet);
            } else {
                const res = await apiCryptoService.encryptText(parsedPublicKey, plaintext);
                setEncryptedPacket(res.encryptedPacket);
                setWarning(res.warning);
            }
        } catch (err: any) {
            setError(err.message || 'An error occurred during text encryption');
        } finally {
            setLoading(false);
        }
    };

    const handleSaveToCloud = async () => {
        if (!encryptedPacket) return;
        setError(null);
        setSuccessMsg(null);

        if (!apiClient.isAuthenticated()) {
            setError('Sign in to your account to save packages in your personal storage');
            return;
        }

        try {
            const saved = await apiClient.savePackage({
                fileName: fileName || 'Encrypted_package.json',
                packet: encryptedPacket,
                ttlHours: ttlHours > 0 ? ttlHours : null,
            });

            if (saved.package.share_token) {
                const shareUrl = `${window.location.origin}/shared/${saved.package.share_token}`;
                setSuccessMsg(`Package saved! Temporary TTL link: ${shareUrl}`);
            } else {
                setSuccessMsg('The encrypted package has been successfully saved to the server!');
            }
        } catch (err: any) {
            setError(err.message || 'Failed to save the package to the server');
        }
    };

    return (
        <div className="tab-pane">
            <div className="grid-two">
                <div
                    className={`dropzone-box ${pubKeyDropzone.isDragging ? 'dragging' : ''}`}
                    onDragOver={pubKeyDropzone.onDragOver}
                    onDragLeave={pubKeyDropzone.onDragLeave}
                    onDrop={pubKeyDropzone.onDrop}
                >
                    <div className="label-row">
                        <label>Recipient Public Key (Drag & Drop JSON)</label>
                        <label className="file-upload-btn">
                            <Upload size={13} /> Load file
                            <input type="file" accept=".json,.txt" onChange={pubKeyDropzone.onFileSelect} hidden />
                        </label>
                    </div>

                    <textarea
                        rows={6}
                        placeholder="Paste Public Key JSON or drag & drop public_key.json here"
                        value={publicKeyInput}
                        onChange={(e) => setPublicKeyInput(e.target.value)}
                    />
                </div>

                <div>
                    <label>Data To Encrypt</label>
                    <textarea
                        rows={8}
                        placeholder="Enter secret text to encrypt..."
                        value={plaintext}
                        onChange={(e) => setPlaintext(e.target.value)}
                    />
                </div>
            </div>

            {computedFingerprint && (
                <div className={fingerprintMismatch ? 'alert-error' : 'fingerprint-badge'} style={{ marginTop: '12px' }}>
                    {fingerprintMismatch
                        ? `Attention! The key fingerprint does not match the “fingerprint” field. Actual SHA-256: ${computedFingerprint}`
                        : <>Verified Recipient Key Fingerprint (SHA-256): <code>{computedFingerprint}</code></>}
                </div>
            )}

            {error && <div className="alert-error">{error}</div>}
            {warning && <div className="alert-warning">{warning}</div>}
            {successMsg && <div className="alert-success">{successMsg}</div>}

            <button type="button" className="btn-dark-full" onClick={handleEncrypt} disabled={loading}>
                <Lock size={16} />
                {loading ? 'Encrypting...' : 'Encrypt Data'}
            </button>

            <div className="results-section">
                <h4>Encryption results</h4>
                <textarea
                    readOnly
                    rows={6}
                    placeholder="Encrypted data JSON packet"
                    value={encryptedPacket ? JSON.stringify(encryptedPacket, null, 2) : ''}
                />

                {encryptedPacket && apiClient.isAuthenticated() && (
                    <div className="cloud-options-bar">
                        <input
                            type="text"
                            placeholder="File name in the storage"
                            value={fileName}
                            onChange={(e) => setFileName(e.target.value)}
                        />
                        <select value={ttlHours} onChange={(e) => setTtlHours(Number(e.target.value))}>
                            <option value={0}>Store indefinitely</option>
                            <option value={1}>TTL: 1 hour</option>
                            <option value={24}>TTL: 24 hours</option>
                            <option value={168}>TTL: 7 days</option>
                        </select>
                    </div>
                )}

                <div className="grid-two">
                    <button
                        type="button"
                        className="btn-secondary-full"
                        disabled={!encryptedPacket}
                        onClick={() =>
                            encryptedPacket &&
                            fileIoService.downloadJson(fileName || 'encrypted_package.json', encryptedPacket)
                        }
                    >
                        <Download size={15} /> Download
                    </button>

                    <button
                        type="button"
                        className="btn-secondary-full"
                        disabled={!encryptedPacket}
                        onClick={handleSaveToCloud}
                    >
                        <CloudUpload size={15} /> Save in personal storage
                    </button>
                </div>
            </div>
        </div>
    );
}