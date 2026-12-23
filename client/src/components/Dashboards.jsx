import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { GROUPS } from './AuthForm.jsx';

// Loads data, and reloads every 15s so new alerts appear without a refresh
function useData(path, initial) {
  const [data, setData] = useState(initial);
  const reload = useCallback(() => api(path).then(setData).catch(console.error), [path]);
  useEffect(() => {
    reload();
    const timer = setInterval(reload, 15000);
    return () => clearInterval(timer);
  }, [reload]);
  return [data, reload];
}

const run = async (action) => {
  try { await action(); } catch (err) { alert(err.message); }
};

const title = (r) => `${r.bloodGroup}, ${r.units} unit(s), ${r.hospital}, ${r.city}`;

export function Donor({ user, setUser }) {
  const [alerts, reloadAlerts] = useData('/notifications', []);
  const [requests, reloadRequests] = useData('/requests/matching', []);
  const [history] = useData('/donations/mine', []);

  const toggle = () => run(async () =>
    setUser(await api('/me/availability', 'PATCH', { available: !user.available })));

  return (
    <>
      <section>
        <p>Blood group: <b>{user.bloodGroup}</b></p>
        <button onClick={toggle}>{user.available ? 'Available (tap to pause)' : 'Unavailable (tap to resume)'}</button>
      </section>
      <section>
        <h2>Alerts</h2>
        {alerts.filter((a) => !a.read).map((a) => (
          <p key={a._id}>
            {a.message}{' '}
            <button onClick={() => run(async () => { await api(`/notifications/${a._id}/read`, 'PATCH'); reloadAlerts(); })}>Dismiss</button>
          </p>
        ))}
      </section>
      <section>
        <h2>Matching requests</h2>
        {requests.map((r) => (
          <p key={r._id}>
            {r.emergency && <b className="error">Emergency </b>}{title(r)}{' '}
            <button onClick={() => run(async () => {
              await api(`/requests/${r._id}/accept`, 'POST');
              reloadRequests();
              alert('Thank you. The requester can now see your contact details.');
            })}>Accept and share my phone</button>
          </p>
        ))}
      </section>
      <section>
        <h2>Donation history</h2>
        {history.map((d) => <p key={d._id}>{new Date(d.createdAt).toLocaleDateString()}: {d.units} unit(s)</p>)}
      </section>
    </>
  );
}

export function Requester() {
  const [requests, reload] = useData('/requests/mine', []);

  function submit(e) {
    e.preventDefault();
    const form = e.target;
    const body = Object.fromEntries(new FormData(form));
    body.units = Number(body.units);
    body.emergency = body.emergency === 'on';
    run(async () => {
      const { notified } = await api('/requests', 'POST', body);
      alert(`Request created. ${notified} donor(s) alerted.`);
      form.reset();
      reload();
    });
  }

  const close = (id, status) => run(async () => {
    await api(`/requests/${id}/status`, 'PATCH', { status });
    reload();
  });

  return (
    <>
      <section>
        <h2>Request blood</h2>
        <form onSubmit={submit}>
          <input name="patientName" placeholder="Patient name" required />
          <select name="bloodGroup">{GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
          <input name="units" type="number" min="1" max="20" placeholder="Units" required />
          <input name="hospital" placeholder="Hospital" required />
          <input name="city" placeholder="City" required />
          <label><input name="emergency" type="checkbox" /> Emergency</label>
          <button>Submit</button>
        </form>
      </section>
      <section>
        <h2>My requests</h2>
        {requests.map((r) => (
          <article key={r._id}>
            <p>{title(r)}: <b>{r.status}</b></p>
            {r.donors.map((d) => <p key={d._id}>{d.name} ({d.bloodGroup}) {d.phone}</p>)}
            {['open', 'accepted'].includes(r.status) && (
              <>
                <button onClick={() => close(r._id, 'fulfilled')}>Mark fulfilled</button>{' '}
                <button onClick={() => close(r._id, 'cancelled')}>Cancel</button>
              </>
            )}
          </article>
        ))}
      </section>
    </>
  );
}

export function BloodBank() {
  function send(e, path, method) {
    e.preventDefault();
    const form = e.target;
    const body = Object.fromEntries(new FormData(form));
    body.units = Number(body.units);
    run(async () => {
      await api(path, method, body);
      form.reset();
      alert('Saved');
    });
  }

  return (
    <>
      <section>
        <h2>Record a donation</h2>
        <form onSubmit={(e) => send(e, '/donations', 'POST')}>
          <input name="donorEmail" type="email" placeholder="Donor email" required />
          <input name="units" type="number" min="1" max="2" placeholder="Units" required />
          <button>Record</button>
        </form>
      </section>
      <section>
        <h2>Set stock</h2>
        <form onSubmit={(e) => send(e, '/stock', 'PUT')}>
          <select name="bloodGroup">{GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
          <input name="units" type="number" min="0" placeholder="Units" required />
          <button>Update</button>
        </form>
      </section>
    </>
  );
}

export function Admin() {
  const [data, reload] = useData('/admin/overview', { users: [], requests: [], donations: [] });

  return (
    <>
      <section>
        <h2>Users ({data.users.length})</h2>
        {data.users.map((u) => (
          <p key={u._id}>
            {u.name}, {u.role}, {u.city}{' '}
            {u.role !== 'admin' && (
              <button onClick={() => window.confirm(`Delete ${u.name}?`) &&
                run(async () => { await api(`/admin/users/${u._id}`, 'DELETE'); reload(); })}>Delete</button>
            )}
          </p>
        ))}
      </section>
      <section>
        <h2>Requests ({data.requests.length})</h2>
        {data.requests.map((r) => <p key={r._id}>{title(r)}: <b>{r.status}</b></p>)}
      </section>
      <section>
        <h2>Donations ({data.donations.length})</h2>
        {data.donations.map((d) => <p key={d._id}>{d.donor?.name ?? 'Deleted user'}: {d.bloodGroup}, {d.units} unit(s)</p>)}
      </section>
    </>
  );
}

export function StockList() {
  const [stock] = useData('/stock', []);
  return (
    <section>
      <h2>Blood stock</h2>
      {stock.map((s) => (
        <p key={s._id}>{s.bloodGroup}: {s.units} unit(s) at {s.bank?.name} ({s.bank?.city}) {s.bank?.phone}</p>
      ))}
    </section>
  );
}
