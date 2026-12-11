import { useEffect, useState } from 'react';
import api, { errMsg } from '../api/client';

export default function Scores() {
    const [stats, setStats] = useState(null);
    const [attempts, setAttempts] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        Promise.all([api.get('/scores/stats'), api.get('/scores')])
            .then(([s, a]) => { setStats(s.data); setAttempts(a.data); })
            .catch((e) => setError(errMsg(e)));
    }, []);

    if (error) return <p className="error">{error}</p>;
    if (!stats) return <p className="center">Loading...</p>;
    if (stats.attempts === 0) return <div className="card center">No quiz attempts yet. Take a quiz first!</div>;

    return (
        <div className="stack">
            <div className="stats">
                <div className="card stat"><span>Attempts</span><h2>{stats.attempts}</h2></div>
                <div className="card stat"><span>Average</span><h2>{stats.avgPercentage}%</h2></div>
                <div className="card stat"><span>Best</span><h2>{stats.bestPercentage}%</h2></div>
                <div className="card stat"><span>Weakest subject</span><h2>{stats.weakestSubject || '-'}</h2></div>
            </div>

            <div className="card">
                <h3>By subject</h3>
                {stats.bySubject.map((s) => (
                    <div key={s.subject} className="bar-row">
                        <span className="bar-label">{s.subject}</span>
                        <div className="bar-track"><div className="bar-fill" style={{ width: `${s.avgPercentage}%` }} /></div>
                        <span className="small">{s.avgPercentage}% · {s.attempts}</span>
                    </div>
                ))}
            </div>

            <div className="card">
                <h3>Recent trend (last 10)</h3>
                <div className="trend">
                    {stats.recentTrend.map((t, i) => (
                        <div key={i} className="trend-col" title={`${t.percentage}% on ${new Date(t.date).toLocaleDateString()}`}>
                            <div className="trend-bar" style={{ height: `${Math.max(t.percentage, 3)}%` }} />
                            <span className="small">{t.percentage}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="card">
                <h3>History</h3>
                <table className="table">
                    <thead><tr><th>Quiz</th><th>Subject</th><th>Score</th><th>Date</th></tr></thead>
                    <tbody>
                        {attempts.map((a) => (
                            <tr key={a._id}>
                                <td>{a.quizTitle}</td><td>{a.subject}</td>
                                <td>{a.score}/{a.total} ({a.percentage}%)</td>
                                <td>{new Date(a.takenAt).toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}