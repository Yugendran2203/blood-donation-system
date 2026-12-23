import { useEffect, useState } from 'react';
import { api } from './api.js';
import AuthForm from './components/AuthForm.jsx';
import { Donor, Requester, BloodBank, Admin, StockList } from './components/Dashboards.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api('/me').then(setUser)
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  if (loading) return <main>Loading...</main>;
  if (!user) return <main><AuthForm onLogin={setUser} /></main>;

  return (
    <main>
      <header>
        <h1>{user.name} <small>({user.role})</small></h1>
        <button onClick={logout}>Log out</button>
      </header>
      {user.role === 'donor' && <Donor user={user} setUser={setUser} />}
      {['patient', 'hospital'].includes(user.role) && <Requester />}
      {user.role === 'bloodbank' && <BloodBank />}
      {user.role === 'admin' && <Admin />}
      <StockList />
    </main>
  );
}
