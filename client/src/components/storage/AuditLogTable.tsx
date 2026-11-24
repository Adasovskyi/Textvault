import type { AuditLogItem } from '../../services/api-client';

interface AuditLogTableProps {
    logs: AuditLogItem[];
}

export function AuditLogTable({ logs }: AuditLogTableProps) {
    return (
        <div className="storage-card" style={{ marginTop: '24px' }}>
            <div className="storage-header">
                <h3>Security Audit Log</h3>
                <span className="badge-total">{logs.length} EVENTS</span>
            </div>

            <table className="storage-table">
                <thead>
                <tr>
                    <th>Timestamp</th>
                    <th>Event Action</th>
                    <th>Details</th>
                </tr>
                </thead>
                <tbody>
                {logs.map((log) => (
                    <tr key={log.id}>
                        <td>{new Date(log.created_at).toLocaleString()}</td>
                        <td>
                            <code>{log.action}</code>
                        </td>
                        <td className="text-muted">{JSON.stringify(log.metadata)}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}