import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api/client';

function QuizList() {
    const navigate = useNavigate();
    const [notes, setNotes] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [form, setForm] = useState({ noteId: '', numQuestions: 5, difficulty: 'medium', topic: '' });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const load = () => api.get('/quizzes').then((r) => setQuizzes(r.data)).catch((e) => setError(errMsg(e)));

    useEffect(() => {
        api.get('/notes').then((r) => setNotes(r.data)).catch(() => { });
        load();
    }, []);

    const generate = async (e) => {
        e.preventDefault();
        setBusy(true); setError('');
        try {
            const res = await api.post('/quizzes/generate', {
                ...form, numQuestions: Number(form.numQuestions), topic: form.topic || undefined,
            });
            navigate(`/quizzes/${res.data._id}`);
        } catch (err) { setError(errMsg(err)); }
        finally { setBusy(false); }
    };

    const remove = async (id) => {
        if (!confirm('Delete this quiz and its attempts?')) return;
        await api.delete(`/quizzes/${id}`).catch((e) => setError(errMsg(e)));
        load();
    };

    return (
        <div className="grid-2">
            <section className="card">
                <h3>Generate quiz with AI</h3>
                {error && <p className="error">{error}</p>}
                <form onSubmit={generate}>
                    <select required value={form.noteId} onChange={(e) => setForm({ ...form, noteId: e.target.value })}>
                        <option value="">Select a note</option>
                        {notes.map((n) => <option key={n._id} value={n._id}>{n.title}</option>)}
                    </select>
                    <input placeholder="Topic (optional, e.g. deadlock)"
                        value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
                    <div className="row">
                        <input type="number" min="1" max="15"
                            value={form.numQuestions} onChange={(e) => setForm({ ...form, numQuestions: e.target.value })} />
                        <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                        </select>
                    </div>
                    <button className="btn" disabled={busy}>{busy ? 'Generating (10-20s)...' : 'Generate quiz'}</button>
                </form>
            </section>

            <section className="card">
                <h3>My quizzes</h3>
                {quizzes.length === 0 && <p className="muted">No quizzes yet.</p>}
                <ul className="list">
                    {quizzes.map((q) => (
                        <li key={q._id} className="list-item">
                            <div className="clickable" onClick={() => navigate(`/quizzes/${q._id}`)}>
                                <strong>{q.title}</strong>
                                <span className="badge">{q.difficulty}</span>
                                <span className="muted small"> {q.numQuestions} Qs</span>
                            </div>
                            <button className="btn-danger" onClick={() => remove(q._id)}>Delete</button>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}

function TakeQuiz({ id }) {
    const navigate = useNavigate();
    const [quiz, setQuiz] = useState(null);
    const [answers, setAnswers] = useState([]);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api.get(`/quizzes/${id}`)
            .then((r) => { setQuiz(r.data); setAnswers(Array(r.data.questions.length).fill(-1)); })
            .catch((e) => setError(errMsg(e)));
    }, [id]);

    const submit = async () => {
        if (answers.includes(-1) && !confirm('Some questions are unanswered. Submit anyway?')) return;
        setBusy(true);
        try { setResult((await api.post(`/quizzes/${id}/submit`, { answers })).data); window.scrollTo(0, 0); }
        catch (e) { setError(errMsg(e)); }
        finally { setBusy(false); }
    };

    const retake = () => { setResult(null); setAnswers(Array(quiz.questions.length).fill(-1)); };

    if (error) return <p className="error">{error}</p>;
    if (!quiz) return <p className="center">Loading quiz...</p>;

    return (
        <div className="card">
            <div className="row between">
                <h3>{quiz.title}</h3>
                <button className="btn-outline" onClick={() => navigate('/quizzes')}>← Back</button>
            </div>

            {result && (
                <div className="score-box">
                    <h2>{result.score} / {result.total} ({result.percentage}%)</h2>
                    <button className="btn" onClick={retake}>Retake</button>
                </div>
            )}

            {quiz.questions.map((q, qi) => {
                const r = result?.results[qi];
                return (
                    <div key={qi} className="question">
                        <p><strong>Q{qi + 1}.</strong> {q.question}</p>
                        {q.options.map((opt, oi) => {
                            let cls = 'option';
                            if (r) {
                                if (oi === r.correct) cls += ' correct';
                                else if (oi === r.chosen) cls += ' wrong';
                            } else if (answers[qi] === oi) cls += ' chosen';
                            return (
                                <label key={oi} className={cls}>
                                    <input type="radio" name={`q${qi}`} disabled={!!result}
                                        checked={answers[qi] === oi}
                                        onChange={() => setAnswers(answers.map((a, i) => (i === qi ? oi : a)))} />
                                    {opt}
                                </label>
                            );
                        })}
                        {r && <p className="small muted">💡 {r.explanation}</p>}
                    </div>
                );
            })}

            {!result && <button className="btn" onClick={submit} disabled={busy}>{busy ? 'Submitting...' : 'Submit quiz'}</button>}
        </div>
    );
}

export default function Quizzes() {
    const { id } = useParams();
    return id ? <TakeQuiz id={id} /> : <QuizList />;
}