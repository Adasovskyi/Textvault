import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { webCryptoService } from '../services/web-crypto.service';
import { apiClient } from '../services/api-client';

export function RegisterPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const v = webCryptoService.validatePasswordStrength(password);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!v.isValid) {
            setError('Password does not match the requirements');
            return;
        }
        if (password !== confirm) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);
        try {
            await apiClient.register(email, password);
            navigate('/login');
        } catch (err: any) {
            setError(err.message || 'Registration error');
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
                    <h2>Register</h2>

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
                            placeholder="StrongPassword123!"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <div className="password-hints">
                            <span className={v.hasMinLength ? 'ok' : ''}>✓ 8+ symbols</span>
                            <span className={v.hasUppercase ? 'ok' : ''}>✓ One uppercase</span>
                            <span className={v.hasNumber ? 'ok' : ''}>✓ One number</span>
                            <span className={v.hasSpecialChar ? 'ok' : ''}>✓ Special character</span>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Confirm</label>
                        <input
                            type="password"
                            required
                            placeholder="Confirm password"
                            value={confirm}
                            onChange={(e) => setConfirm(e.target.value)}
                        />
                    </div>

                    <button type="submit" className="btn-dark-full" disabled={loading}>
                        {loading ? 'Creating...' : 'Create Account'}
                    </button>

                    <p className="auth-switch">
                        Already have an account? <Link to="/login">Login</Link>
                    </p>
                </form>
            </main>
        </div>
    );
}