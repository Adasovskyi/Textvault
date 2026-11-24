import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { apiClient } from '../../services/api-client';

export function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const isAuthenticated = apiClient.isAuthenticated();
    const isStoragePage = location.pathname === '/storage';

    const handleLogout = async () => {
        await apiClient.logout();
        navigate('/');
    };

    return (
        <header className="navbar">
            <Link to="/" className="navbar-brand">
                <div className="logo-box">
                    <ShieldCheck size={20} />
                </div>
                <span>TextVault</span>
            </Link>

            <nav className="navbar-links">
                <span className="nav-muted">Zero-Knowledge</span>
                <a
                    href="https://w3c.github.io/webcrypto/"
                    target="_blank"
                    rel="noreferrer"
                    className="nav-muted"
                >
                    W3C WebCrypto
                </a>
            </nav>

            <div className="navbar-actions">
                {!isAuthenticated ? (
                    <>
                        <Link to="/login" className="btn-text">
                            Login
                        </Link>
                        <Link to="/register" className="btn-primary-sm">
                            Register
                        </Link>
                    </>
                ) : isStoragePage ? (
                    <Link to="/" className="btn-primary-sm">
                        Tools
                    </Link>
                ) : (
                    <>
                        <button type="button" onClick={handleLogout} className="btn-text">
                            Log out
                        </button>
                        <Link to="/storage" className="btn-primary-sm">
                            Personal storage
                        </Link>
                    </>
                )}
            </div>
        </header>
    );
}