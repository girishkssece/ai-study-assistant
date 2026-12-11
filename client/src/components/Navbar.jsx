import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => { logout(); navigate('/login'); };

    return (
        <nav className="navbar">
            <div className="brand">📚 AI Study Assistant</div>
            <div className="links">
                <NavLink to="/notes">Notes</NavLink>
                <NavLink to="/ask">Ask AI</NavLink>
                <NavLink to="/quizzes">Quizzes</NavLink>
                <NavLink to="/scores">Scores</NavLink>
            </div>
            <div className="user">
                <span>{user?.name}</span>
                <button className="btn-outline" onClick={handleLogout}>Logout</button>
            </div>
        </nav>
    );
}