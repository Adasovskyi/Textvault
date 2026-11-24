import { useState, useCallback, useEffect } from 'react';
import { Download, Unlock, Timer, Upload } from 'lucide-react';
import {
    webCryptoService,
    type DecryptedResultPacket,
} from '../../services/web-crypto.service';
import { apiCryptoService } from '../../services/api-crypto.service';
import { fileIoService } from '../../services/file-io.service';
import { useAutoWipe } from '../../hooks/useAutoWipe';
import { useDropzone } from '../../hooks/useDropzone';
import type { CryptoExecutionMode } from './ModeToggle';

interface DecryptTabProps {
    mode: CryptoExecutionMode;
    initialEncryptedJson?: string;
}

export function DecryptTab({ mode, initialEncryptedJson }: DecryptTabProps) {
    const [password, setPassword] = useState('');
    const [encryptedDataInput, setEncryptedDataInput] = useState(initialEncryptedJson || '');
    const [privateKeyInput, setPrivateKeyInput] = useState('');
    const [decryptedResult, setDecryptedResult] = useState<DecryptedResultPacket | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [warning, setWarning] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (initialEncryptedJson) {
            setEncryptedDataInput(initialEncryptedJson);
        }
    }, [initialEncryptedJson]);

    const handleWipeMemory = useCallback(() => {
        setDecryptedResult(null);
        setPassword('');
    }, []);

    const secondsLeft = useAutoWipe(Boolean(decryptedResult), handleWipeMemory, 60);

    const encryptedDropzone = useDropzone((content) => {
        setEncryptedDataInput(content);
        setError(null);
    });

    const privKeyDropzone = useDropzone((content) => {
        setPrivateKeyInput(content);
        setError(null);
    });

    const handleDecrypt = async () => {
        setError(null);
        setWarning(null);

        if (!password || !encryptedDataInput.trim() || !privateKeyInput.trim()) {
            setError('Enter the encrypted data, the private key packet, and the password');
            return;
        }

        setLoading(true);
        try {
            const parsedEncrypted = fileIoService.parseEncryptedDataPacket(encryptedDataInput);
            const parsedPrivKey = fileIoService.parsePrivateKeyPacket(privateKeyInput);

            if (mode === 'ZERO_KNOWLEDGE') {
                const res = await webCryptoService.decryptText(parsedPrivKey, parsedEncrypted, password);
                setDecryptedResult(res);
            } else {
                const res = await apiCryptoService.decryptText(parsedPrivKey, parsedEncrypted, password);
                setDecryptedResult(res);
                setWarning(res.warning);
            }
        } catch (err: any) {
            setError(err.message || 'Incorrect password or corrupted data packet');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="tab-pane">
            <div className="form-group">
                <label>Private Key Password</label>
                <input
                    type="password"
                    placeholder="Enter a secure password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </div>

            <div className="grid-two">
                <div
                    className={`dropzone-box ${encryptedDropzone.isDragging ? 'dragging' : ''}`}
                    onDragOver={encryptedDropzone.onDragOver}
                    onDragLeave={encryptedDropzone.onDragLeave}
                    onDrop={encryptedDropzone.onDrop}
                >
                    <div className="label-row">
                        <label>Encrypted Data (Drag & Drop JSON)</label>
                        <label className="file-upload-btn">
                            <Upload size={13} /> Load file
                            <input type="file" accept=".json,.txt" onChange={encryptedDropzone.onFileSelect} hidden />
                        </label>
                    </div>
                    <textarea
                        rows={6}
                        placeholder="Encrypted data JSON"
                        value={encryptedDataInput}
                        onChange={(e) => setEncryptedDataInput(e.target.value)}
                    />
                </div>

                <div
                    className={`dropzone-box ${privKeyDropzone.isDragging ? 'dragging' : ''}`}
                    onDragOver={privKeyDropzone.onDragOver}
                    onDragLeave={privKeyDropzone.onDragLeave}
                    onDrop={privKeyDropzone.onDrop}
                >
                    <div className="label-row">
                        <label>Encrypted Private Key (Drag & Drop JSON)</label>
                        <label className="file-upload-btn">
                            <Upload size={13} /> Load file
                            <input type="file" accept=".json,.txt" onChange={privKeyDropzone.onFileSelect} hidden />
                        </label>
                    </div>
                    <textarea
                        rows={6}
                        placeholder="Encrypted private key JSON"
                        value={privateKeyInput}
                        onChange={(e) => setPrivateKeyInput(e.target.value)}
                    />
                </div>
            </div>

            {error && <div className="alert-error">{error}</div>}
            {warning && <div className="alert-warning">{warning}</div>}

            <button type="button" className="btn-dark-full" onClick={handleDecrypt} disabled={loading}>
                <Unlock size={16} />
                {loading ? 'Decrypting...' : 'Decrypt'}
            </button>

            <div className="results-section">
                <div className="label-row">
                    <h4>Decryption results</h4>
                    {decryptedResult && (
                        <span className="wipe-timer">
              <Timer size={14} /> Auto-wipe in {secondsLeft}s
            </span>
                    )}
                </div>

                <textarea
                    readOnly
                    rows={5}
                    placeholder="Decrypted plaintext will appear here..."
                    value={decryptedResult ? decryptedResult.plaintext : ''}
                />

                <div className="grid-two">
                    <button
                        type="button"
                        className="btn-secondary-full"
                        disabled={!decryptedResult}
                        onClick={() =>
                            decryptedResult &&
                            fileIoService.downloadText('decrypted_message.txt', decryptedResult.plaintext)
                        }
                    >
                        <Download size={15} /> Download (.txt)
                    </button>

                    <button
                        type="button"
                        className="btn-secondary-full"
                        disabled={!decryptedResult}
                        onClick={() =>
                            decryptedResult &&
                            fileIoService.downloadJson('decrypted_result.json', decryptedResult)
                        }
                    >
                        <Download size={15} /> Download (.json)
                    </button>
                </div>
            </div>
        </div>
    );
}