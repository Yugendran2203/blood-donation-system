import { useState } from 'react';
import { api } from '../api.js';

export const GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

export default function AuthForm({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    try {
      const data = await api(`/auth/${register ? 'register' : 'login'}`, 'POST', body);
      localStorage.setItem('token', data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>{register ? 'Create account' : 'Log in'}</h1>
      <form onSubmit={submit}>
        {register && (
          <>
            <input name="name" placeholder="Name" required />
            <input name="phone" placeholder="Phone" required />
            <input name="city" placeholder="City" required />
            <select name="role">
              <option value="donor">Donor</option>
              <option value="patient">Patient</option>
              <option value="hospital">Hospital</option>
              <option value="bloodbank">Blood bank</option>
            </select>
            <select name="bloodGroup">
              <option value="">Blood group (donors)</option>
              {GROUPS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </>
        )}
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Password" required />
        <button>{register ? 'Register' : 'Log in'}</button>
      </form>
      {error && <p className="error">{error}</p>}
      <button className="link" onClick={() => setRegister(!register)}>
        {register ? 'I already have an account' : 'Create a new account'}
      </button>
    </section>
  );
}
