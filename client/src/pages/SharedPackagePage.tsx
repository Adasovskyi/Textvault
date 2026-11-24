import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Unlock } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { apiClient } from '../services/api-client';
import type { EncryptedDataPacket } from '../services/web-crypto.service';

export function SharedPackagePage() {
    const { token } = useParams<{ token: string }>();
    const navigate = useNavigate();
    const [fileName, setFileName] = useState('');
    const [packet, setPacket] = useState<EncryptedDataPacket | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!token) return;
        apiClient
            .getSharedPackage(token)
            .then((res) => {
                setFileName(res.fileName);
                setPacket(res.packet);
            })
            .catch((err) => setError(err.message));
    }, [token]);

    return (
        <div className="page-wrapper">
            <Navbar />
            <main className="main-container">
                <div className="crypto-card" style={{ padding: '28px' }}>
                    <h2>Shared Encrypted Package: {fileName || 'Loading...'}</h2>

                    {error && <div className="alert-error">{error}</div>}

                    {packet && (
                        <>
                            <textarea readOnly rows={8} value={JSON.stringify(packet, null, 2)} />
                            <button
                                type="button"
                                className="btn-dark-full"
                                onClick={() =>
                                    navigate('/', {
                                        state: { decryptPacketJson: JSON.stringify(packet, null, 2) },
                                    })
                                }
                            >
                                <Unlock size={16} /> Open in decrypt tab
                            </button>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}