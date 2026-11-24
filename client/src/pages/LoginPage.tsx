import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { apiClient } from '../services/api-client';

export function LoginPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await apiClient.login(email, password);
            navigate('/storage');
        } catch (err: any) {
            setError(err.message || 'Login error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-wrapper">
            <Navbar />
            <main className="auth-container">
                <form className="auth-card" onSubmit={handleSubmit}>
                    <div className="auth-icon">
                        <Lock size={22} />
                    </div>
                    <h2>Login</h2>

                    {error && <div className="alert-error">{error}</div>}

                    <div className="form-group">
                        <label>Email</label>
                        <input
                            type="email"
                            required
                            placeholder="example.email@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            required
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    <button type="submit" className="btn-dark-full" disabled={loading}>
                        {loading ? 'Signing in...' : 'Login'}
                    </button>

                    <p className="auth-switch">
                        Do not have an account? <Link to="/register">Register</Link>
                    </p>
                </form>
            </main>
        </div>
    );
}