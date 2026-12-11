import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';

export default function Register() {
    const { user, register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    if (user) return <Navigate to="/notes" replace />;

    const submit = async (e) => {
        e.preventDefault();
        if (form.password.length < 6) return setError('Password must be at least 6 characters');
        setError(''); setBusy(true);
        try {
            await register(form.name, form.email, form.password);
            navigate('/notes');
        } catch (err) { setError(errMsg(err)); }
        finally { setBusy(false); }
    };

    return (
        <div className="auth-page">
            <form className="card auth-card" onSubmit={submit}>
                <h2>Create account</h2>
                {error && <p className="error">{error}</p>}
                <input placeholder="Name" required
                    value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <input type="email" placeholder="Email" required
                    value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <input type="password" placeholder="Password (min 6)" required
                    value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button className="btn" disabled={busy}>{busy ? 'Creating...' : 'Register'}</button>
                <p>Have an account? <Link to="/login">Login</Link></p>
            </form>
        </div>
    );
}