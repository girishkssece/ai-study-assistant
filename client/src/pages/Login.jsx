import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';

export default function Login() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    if (user) return <Navigate to="/notes" replace />;

    const submit = async (e) => {
        e.preventDefault();
        setError(''); setBusy(true);
        try {
            await login(form.email, form.password);
            navigate('/notes');
        } catch (err) { setError(errMsg(err)); }
        finally { setBusy(false); }
    };

    return (
        <div className="auth-page">
            <form className="card auth-card" onSubmit={submit}>
                <h2>Login</h2>
                {error && <p className="error">{error}</p>}
                <input type="email" placeholder="Email" required
                    value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <input type="password" placeholder="Password" required
                    value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button className="btn" disabled={busy}>{busy ? 'Logging in...' : 'Login'}</button>
                <p>No account? <Link to="/register">Register</Link></p>
            </form>
        </div>
    );
}