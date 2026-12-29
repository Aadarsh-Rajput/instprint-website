import { useEffect, useState } from 'react';
import { addItem, listItems, updateItem } from '../services/store.js';
import { formatRupees, makeGroupCode } from '../utils/pricing.js';

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [yourName, setYourName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [active, setActive] = useState(null);
  const [memberName, setMemberName] = useState('');
  const [memberPages, setMemberPages] = useState('');
  const [memberAmount, setMemberAmount] = useState('');
  const [error, setError] = useState('');

  const load = () => listItems('groups').then(setGroups);
  useEffect(load, []);

  async function createGroup(event) {
    event.preventDefault();
    const group = await addItem('groups', {
      code: makeGroupCode(), name: groupName, members: [],
    });
    setActive(group);
    load();
  }

  function joinGroup(event) {
    event.preventDefault();
    const found = groups.find((g) => g.code === joinCode.trim().toUpperCase());
    setActive(found || null);
    setError(found ? '' : 'No group found with that code.');
  }

  async function addMember(event) {
    event.preventDefault();
    const members = [
      ...(active.members || []),
      { name: memberName, pages: Number(memberPages), amount: Number(memberAmount) },
    ];
    await updateItem('groups', active.id, { members });
    setActive({ ...active, members });
    setMemberName(''); setMemberPages(''); setMemberAmount('');
    load();
  }

  const total = (active?.members || []).reduce((sum, m) => sum + m.amount, 0);

  return (
    <main className="section narrow">
      <h1>Group printing</h1>
      <p className="muted">
        Printing notes for the whole group? Create a group, share the code, and add each
        member's pages and amount so the bill split is clear for everyone.
      </p>

      <div className="grid two">
        <form onSubmit={createGroup} className="form card">
          <h3>Create a group</h3>
          <label>Group name<input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="CSE-A notes" required /></label>
          <label>Your name<input value={yourName} onChange={(e) => setYourName(e.target.value)} required /></label>
          <button className="btn primary">Create group</button>
        </form>
        <form onSubmit={joinGroup} className="form card">
          <h3>Join with a code</h3>
          <label>Group code<input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} required /></label>
          <button className="btn">Join group</button>
          {error && <p className="error">{error}</p>}
        </form>
      </div>

      {active && (
        <section className="card">
          <h3>{active.name}</h3>
          <p>Share this group code: <strong className="otp">{active.code}</strong></p>
          {(active.members || []).length > 0 && (
            <table className="rate-table">
              <thead><tr><th>Member</th><th>Pages</th><th>Share</th></tr></thead>
              <tbody>
                {active.members.map((m, i) => (
                  <tr key={i}><td>{m.name}</td><td>{m.pages}</td><td>{formatRupees(m.amount)}</td></tr>
                ))}
                <tr><td><strong>Total</strong></td><td></td><td><strong>{formatRupees(total)}</strong></td></tr>
              </tbody>
            </table>
          )}
          <form onSubmit={addMember} className="form">
            <div className="form-row">
              <label>Member name<input value={memberName} onChange={(e) => setMemberName(e.target.value)} required /></label>
              <label>Pages<input type="number" min="1" value={memberPages} onChange={(e) => setMemberPages(e.target.value)} required /></label>
              <label>Amount (₹)<input type="number" min="0" value={memberAmount} onChange={(e) => setMemberAmount(e.target.value)} required /></label>
            </div>
            <button className="btn">Add member</button>
          </form>
        </section>
      )}
    </main>
  );
}
