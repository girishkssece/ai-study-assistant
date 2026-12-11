import { useEffect, useState } from 'react';
import api, { errMsg } from '../api/client';

export default function Notes() {
    const [notes, setNotes] = useState([]);
    const [selected, setSelected] = useState(null);
    const [mode, setMode] = useState('type'); // 'type' | 'upload'
    const [form, setForm] = useState({ title: '', subject: '', content: '' });
    const [file, setFile] = useState(null);
    const [search, setSearch] = useState('');
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState({ type: '', text: '' });

    const load = async () => {
        try {
            const res = await api.get('/notes', { params: search ? { search } : {} });
            setNotes(res.data);
        } catch (err) { setMsg({ type: 'error', text: errMsg(err) }); }
    };

    useEffect(() => { load(); }, []); // eslint-disable-line

    const create = async (e) => {
        e.preventDefault();
        setBusy(true); setMsg({ type: '', text: '' });
        try {
            let res;
            if (mode === 'upload') {
                if (!file) throw new Error('Choose a file');
                const fd = new FormData();
                fd.append('file', file);
                if (form.title) fd.append('title', form.title);
                if (form.subject) fd.append('subject', form.subject);
                res = await api.post('/notes/upload', fd);
            } else {
                res = await api.post('/notes', form);
            }
            setMsg({ type: 'success', text: `Saved "${res.data.title}" (${res.data.chunksIndexed} chunks indexed for AI)` });
            setForm({ title: '', subject: '', content: '' });
            setFile(null);
            e.target.reset();
            load();
        } catch (err) { setMsg({ type: 'error', text: errMsg(err) }); }
        finally { setBusy(false); }
    };

    const open = async (id) => {
        try { setSelected((await api.get(`/notes/${id}`)).data); }
        catch (err) { setMsg({ type: 'error', text: errMsg(err) }); }
    };

    const remove = async (id) => {
        if (!confirm('Delete this note and its quizzes?')) return;
        try {
            await api.delete(`/notes/${id}`);
            if (selected?._id === id) setSelected(null);
            load();
        } catch (err) { setMsg({ type: 'error', text: errMsg(err) }); }
    };

    return (
        <div className="grid-2">
            <section className="card">
                <h3>Add note</h3>
                <div className="tabs">
                    <button className={mode === 'type' ? 'tab active' : 'tab'} onClick={() => setMode('type')}>Type</button>
                    <button className={mode === 'upload' ? 'tab active' : 'tab'} onClick={() => setMode('upload')}>Upload PDF/TXT</button>
                </div>
                {msg.text && <p className={msg.type === 'error' ? 'error' : 'success'}>{msg.text}</p>}
                <form onSubmit={create}>
                    <input placeholder={mode === 'upload' ? 'Title (optional)' : 'Title'} required={mode === 'type'}
                        value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                    <input placeholder="Subject (e.g. OS, DBMS)"
                        value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                    {mode === 'type' ? (
                        <textarea placeholder="Write your notes..." required
                            value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
                    ) : (
                        <input type="file" accept=".pdf,.txt,.md" onChange={(e) => setFile(e.target.files[0])} />
                    )}
                    <button className="btn" disabled={busy}>{busy ? 'Saving & indexing...' : 'Save note'}</button>
                </form>
            </section>

            <section className="card">
                <h3>My notes</h3>
                <div className="row">
                    <input placeholder="Search by title" value={search} onChange={(e) => setSearch(e.target.value)} />
                    <button className="btn-outline" onClick={load}>Search</button>
                </div>
                {notes.length === 0 && <p className="muted">No notes yet.</p>}
                <ul className="list">
                    {notes.map((n) => (
                        <li key={n._id} className="list-item">
                            <div onClick={() => open(n._id)} className="clickable">
                                <strong>{n.title}</strong>
                                <span className="badge">{n.subject}</span>
                                {n.source === 'upload' && <span className="muted small"> 📄 {n.fileName}</span>}
                            </div>
                            <button className="btn-danger" onClick={() => remove(n._id)}>Delete</button>
                        </li>
                    ))}
                </ul>
            </section>

            {selected && (
                <section className="card full">
                    <div className="row between">
                        <h3>{selected.title} <span className="badge">{selected.subject}</span></h3>
                        <button className="btn-outline" onClick={() => setSelected(null)}>Close</button>
                    </div>
                    <pre className="note-content">{selected.content}</pre>
                </section>
            )}
        </div>
    );
}