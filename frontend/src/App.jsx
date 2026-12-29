import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from './api';
import { PAGES } from './pages';
import Resource from './Resource';

function Login({ onLogin }) {
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    try { onLogin(await api('auth/login', Object.fromEntries(new FormData(e.target)))); }
    catch (err) { setError(err.message); }
  }
  return (
    <form className="login" onSubmit={submit}>
      <h1>Hospital Management System</h1>
      <label>Email<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" required /></label>
      <p className="error">{error}</p>
      <button>Log in</button>
    </form>
  );
}

function Dashboard({ tick }) {
  const [data, setData] = useState();
  useEffect(() => { api('dashboard').then(setData); }, [tick]);
  if (!data) return <p>Loading…</p>;
  return (
    <>
      <h2>Live bed board</h2>
      <div className="beds">
        {data.beds.map((b) => <div key={b._id} className={'bed ' + b.status.split(' ')[0]}><strong>{b.number}</strong>{b.ward?.name}<span>{b.status}</span></div>)}
        {!data.beds.length && <p>No beds yet. Super Admin can add a ward, then beds.</p>}
      </div>
      <dl>{Object.entries(data.counts).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(sessionStorage.user || 'null'));
  const [page, setPage] = useState('dashboard');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!user) return;
    const socket = io({ auth: { token: sessionStorage.token } });
    const refresh = () => setTick((t) => t + 1);
    socket.on('changed', refresh);
    const timer = setInterval(refresh, 60000);
    return () => { socket.close(); clearInterval(timer); };
  }, [user]);

  if (!user) return <Login onLogin={({ token, user }) => { sessionStorage.token = token; sessionStorage.user = JSON.stringify(user); setUser(user); }} />;
  return (
    <div className="shell">
      <nav>
        <b>{user.name}<small>{user.role}</small></b>
        <button className={page === 'dashboard' ? 'on' : ''} onClick={() => setPage('dashboard')}>Dashboard</button>
        {Object.entries(PAGES).filter(([, p]) => p.view.includes(user.role)).map(([k, p]) => <button key={k} className={page === k ? 'on' : ''} onClick={() => setPage(k)}>{p.title}</button>)}
        <button onClick={() => { sessionStorage.clear(); location.reload(); }}>Log out</button>
      </nav>
      <main>{page === 'dashboard' ? <Dashboard tick={tick} /> : <Resource key={page} name={page} role={user.role} tick={tick} />}</main>
    </div>
  );
}
