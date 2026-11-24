import type { StoredPackageItem } from '../../services/api-client';
import { fileIoService } from '../../services/file-io.service';

interface PackageTableProps {
    packages: StoredPackageItem[];
    onDecryptPackage: (pkg: StoredPackageItem) => void;
    onDeletePackage: (id: string) => void;
    onSharePackage: (pkg: StoredPackageItem) => void;
}

export function PackageTable({
                                 packages,
                                 onDecryptPackage,
                                 onDeletePackage,
                                 onSharePackage,
                             }: PackageTableProps) {
    const formatBytes = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        return `${(bytes / 1024).toFixed(1)} KB`;
    };

    return (
        <div className="storage-card">
            <div className="storage-header">
                <h3>Your Encrypted Packages</h3>
                <span className="badge-total">{packages.length} TOTAL</span>
            </div>

            {packages.length === 0 ? (
                <p className="text-muted">No encrypted packets in storage.</p>
            ) : (
                <table className="storage-table">
                    <thead>
                    <tr>
                        <th>File name</th>
                        <th>Date Created</th>
                        <th>Size</th>
                        <th>TTL</th>
                        <th>Actions</th>
                    </tr>
                    </thead>
                    <tbody>
                    {packages.map((pkg) => (
                        <tr key={pkg.id}>
                            <td>
                                <strong>{pkg.file_name}</strong>
                            </td>
                            <td>{new Date(pkg.created_at).toLocaleDateString()}</td>
                            <td>{formatBytes(pkg.size_bytes)}</td>
                            <td>
                                {pkg.expires_at ? (
                                    <span className="tag-ttl">
                      Until {new Date(pkg.expires_at).toLocaleString()}
                    </span>
                                ) : (
                                    <span className="text-muted">Permanent</span>
                                )}
                            </td>
                            <td className="actions-cell">
                                <button
                                    type="button"
                                    className="btn-action"
                                    onClick={() => fileIoService.downloadJson(pkg.file_name, pkg.packet_json)}
                                >
                                    Download
                                </button>
                                <button
                                    type="button"
                                    className="btn-action"
                                    onClick={() => onDecryptPackage(pkg)}
                                >
                                    Decrypt
                                </button>
                                <button
                                    type="button"
                                    className="btn-action"
                                    onClick={() => onSharePackage(pkg)}
                                >
                                    Share TTL
                                </button>
                                <button
                                    type="button"
                                    className="btn-action-danger"
                                    onClick={() => onDeletePackage(pkg.id)}
                                >
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}