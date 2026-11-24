import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { PackageTable } from '../components/storage/PackageTable';
import { ShareLinkModal } from '../components/storage/ShareLinkModal';
import { DeleteAccountModal } from '../components/storage/DeleteAccountModal';
import { AuditLogTable } from '../components/storage/AuditLogTable';
import {
    apiClient,
    type StoredPackageItem,
    type AuditLogItem,
} from '../services/api-client';

export function PersonalStoragePage() {
    const navigate = useNavigate();
    const user = apiClient.getCurrentUser();
    const [packages, setPackages] = useState<StoredPackageItem[]>([]);
    const [logs, setLogs] = useState<AuditLogItem[]>([]);
    const [shareTarget, setShareTarget] = useState<StoredPackageItem | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadData = async () => {
        setError(null);
        try {
            const [pkgRes, auditRes] = await Promise.all([
                apiClient.listPackages(),
                apiClient.getAuditLogs(),
            ]);
            setPackages(pkgRes.packages);
            setLogs(auditRes.logs);
        } catch (err: any) {
            setError(err.message || 'Failed to load the data');
        }
    };

    useEffect(() => {
        if (!apiClient.isAuthenticated()) {
            navigate('/login');
            return;
        }
        loadData();
    }, [navigate]);

    const handleDecryptPackage = (pkg: StoredPackageItem) => {
        navigate('/', {
            state: { decryptPacketJson: JSON.stringify(pkg.packet_json, null, 2) },
        });
    };

    const handleDeletePackage = async (id: string) => {
        setError(null);
        try {
            await apiClient.deletePackage(id);
            await loadData();
        } catch (err: any) {
            setError(err.message || 'Failed to delete the package');
        }
    };

    const handleLogout = async () => {
        await apiClient.logout();
        navigate('/');
    };

    const handleConfirmDeleteAccount = async (password: string) => {
        await apiClient.deleteAccount(password);
        setShowDeleteModal(false);
        navigate('/');
    };

    return (
        <div className="page-wrapper">
            <Navbar />
            <main className="storage-layout">
                <div className="storage-main">
                    {error && <div className="alert-error">{error}</div>}
                    <PackageTable
                        packages={packages}
                        onDecryptPackage={handleDecryptPackage}
                        onDeletePackage={handleDeletePackage}
                        onSharePackage={(pkg) => setShareTarget(pkg)}
                    />
                    <AuditLogTable logs={logs} />
                </div>

                <aside className="account-sidebar">
                    <div className="storage-card">
                        <h3>Account</h3>
                        <div className="account-row">
                            <span>Email</span>
                            <strong>{user?.email}</strong>
                        </div>
                        <div className="account-row">
                            <span>Registration Date</span>
                            <strong>
                                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                            </strong>
                        </div>

                        <button type="button" className="btn-secondary-full" onClick={handleLogout}>
                            Logout
                        </button>

                        <button
                            type="button"
                            className="btn-danger-full"
                            onClick={() => setShowDeleteModal(true)}
                        >
                            Delete Account & Wipe All Data
                        </button>
                        <p className="warning-tiny">
                            Warning: This action will permanently delete your account, stored encrypted packages,
                            and audit logs.
                        </p>
                    </div>
                </aside>
            </main>

            {shareTarget && (
                <ShareLinkModal
                    pkg={shareTarget}
                    onClose={() => setShareTarget(null)}
                    onUpdated={loadData}
                />
            )}

            {showDeleteModal && (
                <DeleteAccountModal
                    onClose={() => setShowDeleteModal(false)}
                    onConfirm={handleConfirmDeleteAccount}
                />
            )}
        </div>
    );
}