import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Shield, Cloud } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { ModeToggle, type CryptoExecutionMode } from '../components/crypto-tabs/ModeToggle';
import { GenerateKeysTab } from '../components/crypto-tabs/GenerateKeysTab';
import { EncryptTab } from '../components/crypto-tabs/EncryptTab';
import { DecryptTab } from '../components/crypto-tabs/DecryptTab';

type ActiveTab = 'generate' | 'encrypt' | 'decrypt';

export function HomePage() {
    const location = useLocation();
    const [activeTab, setActiveTab] = useState<ActiveTab>('generate');
    const [mode, setMode] = useState<CryptoExecutionMode>('ZERO_KNOWLEDGE');
    const [preloadEncrypted, setPreloadEncrypted] = useState<string | undefined>(undefined);

    useEffect(() => {
        const state = location.state as { decryptPacketJson?: string } | null;
        if (state?.decryptPacketJson) {
            setPreloadEncrypted(state.decryptPacketJson);
            setActiveTab('decrypt');
        }
    }, [location.state]);

    return (
        <div className="page-wrapper">
            <Navbar />

            <main className="main-container">
                <div className="hero-header">
                    <h1>Hybrid encryption in your browser</h1>
                    <p>
                        Secure key generation and data encryption without sending plaintext to the server. Everything works locally.
                    </p>
                </div>

                <ModeToggle mode={mode} onChange={setMode} />

                <div className="crypto-card">
                    <div className="tabs-header">
                        <button
                            type="button"
                            className={`tab-btn ${activeTab === 'generate' ? 'active' : ''}`}
                            onClick={() => setActiveTab('generate')}
                        >
                            Generate keys
                        </button>
                        <button
                            type="button"
                            className={`tab-btn ${activeTab === 'encrypt' ? 'active' : ''}`}
                            onClick={() => setActiveTab('encrypt')}
                        >
                            Encrypt
                        </button>
                        <button
                            type="button"
                            className={`tab-btn ${activeTab === 'decrypt' ? 'active' : ''}`}
                            onClick={() => setActiveTab('decrypt')}
                        >
                            Decrypt
                        </button>
                    </div>

                    {activeTab === 'generate' && <GenerateKeysTab mode={mode} />}
                    {activeTab === 'encrypt' && <EncryptTab mode={mode} />}
                    {activeTab === 'decrypt' && (
                        <DecryptTab mode={mode} initialEncryptedJson={preloadEncrypted} />
                    )}
                </div>

                <div className="features-footer">
                    <div className="feature-item">
                        <div className="feature-icon">
                            <Shield size={20} />
                        </div>
                        <strong>Zero-Knowledge</strong>
                        <span>Your passwords and keys never leave your browser in plain text</span>
                    </div>

                    <div className="feature-item">
                        <div className="feature-icon">
                            <Cloud size={20} />
                        </div>
                        <strong>Cloud management</strong>
                        <span>Manage your encrypted files from anywhere securely</span>
                    </div>
                </div>
            </main>
        </div>
    );
}