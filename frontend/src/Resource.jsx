import { useEffect, useState } from 'react';
import { api } from './api';
import { PAGES } from './pages';

const LABELS = { nurseOk: 'Nurse cleared', pharmacyOk: 'Pharmacy cleared', billingOk: 'Billing cleared' };
const show = (v, col) => {
  if (col in LABELS) return v ? 'Yes' : 'Waiting';
  if (v && typeof v === 'object') return v.name || v.number;
  if (col === 'createdAt' || col === 'givenAt') return v && new Date(v).toLocaleString();
  if (col === 'expiry') return v?.slice(0, 10);
  return String(v ?? '');
};

export default function Resource({ name, role, tick }) {
  const page = PAGES[name];
  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState({});
  const [staff, setStaff] = useState({});
  const [error, setError] = useState('');
  const canAdd = page.add.includes(role);

  const load = () => api(name).then(setRows).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    const needed = new Set(page.fields.filter((f) => f.from && (canAdd || f.n === 'assignedTo')).map((f) => f.from));
    if (name === 'tasks' && ['SuperAdmin', 'Admin', 'Nurse'].includes(role)) needed.add('users');
    needed.forEach((from) => api(from).then((list) => setOptions((o) => ({ ...o, [from]: list }))).catch(() => {}));
  }, [tick]);

  async function run(task) {
    setError('');
    try { await task(); await load(); return true; } catch (e) { setError(e.message); return false; }
  }
  async function add(e) {
    e.preventDefault();
    const form = e.target;
    if (await run(() => api(name, Object.fromEntries(new FormData(form))))) form.reset();
  }
  function edit(row) {
    const field = name === 'labs' ? 'result' : name === 'users' ? 'active' : 'stock';
    const value = field === 'active' ? !row.active : prompt('New ' + field, row[field] || '');
    if (value !== null) run(() => api(`${name}/${row._id}`, { [field]: value }, 'PUT'));
  }
  const choices = (f) => (options[f.from] || []).filter((x) => !f.role || x.role === f.role);

  return (
    <>
      <h2>{page.title}</h2>
      <p className="error" role="alert">{error}</p>
      {canAdd && (
        <form className="add" onSubmit={add}>
          {page.fields.map((f) => (
            <label key={f.n}>{f.n}
              {f.type === 'ref' || f.type === 'select' ? (
                <select name={f.n} required={!f.optional}>
                  <option value="">Choose</option>
                  {f.options?.map((o) => <option key={o}>{o}</option>)}
                  {f.from && choices(f).map((x) => <option key={x._id} value={x._id}>{x.name || x.number}{x.uhid ? ` (${x.uhid})` : ''}{f.from === 'beds' ? ` - ${x.status}` : ''}</option>)}
                </select>
              ) : <input name={f.n} type={f.type} min="0" step="any" required={f.n !== 'allergies'} />}
            </label>
          ))}
          <button>Add</button>
        </form>
      )}
      <div className="scroll">
        <table>
          <thead><tr>{page.cols.map((c) => <th key={c}>{LABELS[c] || c}</th>)}<th>actions</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row._id}>
                {page.cols.map((c) => <td key={c}>{show(row[c], c)}</td>)}
                <td>
                  {name === 'tasks' && row.actions.includes('Assigned') && (
                    <select value={staff[row._id] || ''} onChange={(e) => setStaff({ ...staff, [row._id]: e.target.value })} aria-label="Staff">
                      <option value="">Choose staff</option>
                      {(options.users || []).map((u) => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
                    </select>
                  )}
                  {row.actions.map((a) => <button key={a} onClick={() => run(() => api(`${name}/${row._id}/action`, { to: a, assignedTo: staff[row._id] }))}>{LABELS[a] ? 'Give clearance' : a === 'Assigned' ? 'Assign' : a}</button>)}
                  {page.edit.includes(role) && <button onClick={() => edit(row)}>{name === 'labs' ? 'Enter result' : name === 'users' ? (row.active ? 'Disable' : 'Enable') : 'Update stock'}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>Nothing here yet.</p>}
      </div>
    </>
  );
}
