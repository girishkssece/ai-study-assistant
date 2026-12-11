import { useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../api/client';

export default function AskAI() {
    const [notes, setNotes] = useState([]);
    const [noteId, setNoteId] = useState('');
    const [question, setQuestion] = useState('');
    const [messages, setMessages] = useState([]);
    const [busy, setBusy] = useState(false);
    const bottomRef = useRef(null);

    useEffect(() => { api.get('/notes').then((r) => setNotes(r.data)).catch(() => { }); }, []);
    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

    const ask = async (e) => {
        e.preventDefault();
        const q = question.trim();
        if (!q) return;
        setMessages((m) => [...m, { role: 'user', text: q }]);
        setQuestion(''); setBusy(true);
        try {
            const res = await api.post('/chat/ask', { question: q, ...(noteId && { noteIds: [noteId] }) });
            setMessages((m) => [...m, { role: 'ai', text: res.data.answer, sources: res.data.sources, cached: res.data.cached }]);
        } catch (err) {
            setMessages((m) => [...m, { role: 'ai', text: '⚠️ ' + errMsg(err), sources: [] }]);
        } finally { setBusy(false); }
    };

    return (
        <div className="card chat">
            <div className="row between">
                <h3>Ask your notes</h3>
                <select value={noteId} onChange={(e) => setNoteId(e.target.value)} className="w-auto">
                    <option value="">All notes</option>
                    {notes.map((n) => <option key={n._id} value={n._id}>{n.title}</option>)}
                </select>
            </div>

            <div className="messages">
                {messages.length === 0 && <p className="muted center">Ask anything from your uploaded notes.</p>}
                {messages.map((m, i) => (
                    <div key={i} className={`msg ${m.role}`}>
                        <div className="bubble">
                            <p className="pre">{m.text}</p>
                            {m.sources?.length > 0 && (
                                <details className="sources">
                                    <summary>Sources ({m.sources.length}){m.cached ? ' · cached' : ''}</summary>
                                    {m.sources.map((s) => (
                                        <p key={s.ref} className="small">[{s.ref}] <strong>{s.title}</strong> — {s.snippet}...</p>
                                    ))}
                                </details>
                            )}
                        </div>
                    </div>
                ))}
                {busy && <div className="msg ai"><div className="bubble muted">Thinking...</div></div>}
                <div ref={bottomRef} />
            </div>

            <form onSubmit={ask} className="row">
                <input placeholder="Type your question..." value={question} onChange={(e) => setQuestion(e.target.value)} />
                <button className="btn" disabled={busy}>Ask</button>
            </form>
        </div>
    );
}