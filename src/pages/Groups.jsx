import { useCallback, useEffect, useRef, useState } from 'react';
import { addItem, listItems, updateItem } from '../services/store.js';
import { formatRupees, makeGroupCode } from '../utils/pricing.js';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { showToast } from '../components/Toast.jsx';
import { attemptLock, clearAttempts, lockoutMessage, recordFailedAttempt } from '../utils/security.js';

const GROUP_LOCK_KEY = 'instprint-group-join-attempts';
const MAX_GROUP_MEMBERS = 50;

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [groupName, setGroupName] = useState('');
  const [yourName, setYourName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [active, setActive] = useState(null);
  const [memberName, setMemberName] = useState('');
  const [memberPages, setMemberPages] = useState('');
  const [memberAmount, setMemberAmount] = useState('');
  const [createError, setCreateError] = useState('');
  const [joinError, setJoinError] = useState('');
  const [memberError, setMemberError] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const creatingRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const items = await listItems('groups');
      setGroups(items);
      setLoadState('ready');
      return items;
    } catch {
      setLoadState('error');
      return [];
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createGroup(event) {
    event.preventDefault();
    if (creatingRef.current) return; // block double-submit / double-click
    if (!groupName.trim() || !yourName.trim()) {
      setCreateError('Enter a group name and your name.');
      return;
    }
    creatingRef.current = true;
    setCreating(true);
    setCreateError('');
    try {
      const group = await addItem('groups', {
        code: makeGroupCode(),
        name: groupName.trim().slice(0, 80),
        // The creator is the first member, so the split includes them.
        members: [{ name: yourName.trim().slice(0, 80), pages: 0, amount: 0, creator: true }],
      });
      setActive(group);
      showToast('Group created — share the code with your group');
      setGroupName('');
      setYourName('');
      setJoinError('');
      load();
    } catch {
      setCreateError('Could not create the group. Please try again.');
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }

  async function joinGroup(event) {
    event.preventDefault();
    if (joining) return;
    const wanted = joinCode.trim().toUpperCase();
    if (!wanted) {
      setJoinError('Enter the group code shared with you.');
      return;
    }
    const lock = attemptLock(GROUP_LOCK_KEY);
    if (lock.locked) {
      setJoinError(lockoutMessage(lock.retryAfterMs));
      return;
    }
    setJoining(true);
    try {
      // Reload first so a group created moments ago (or on another tab) is found.
      const items = await load();
      const found = items.find((g) => String(g.code || '').toUpperCase() === wanted);
      if (found) {
        clearAttempts(GROUP_LOCK_KEY);
        setActive(found);
        showToast('Group joined — bill split is ready');
        setJoinError('');
        setJoinCode('');
      } else {
        // Keep the currently open group visible; only show the error.
        const failed = recordFailedAttempt(GROUP_LOCK_KEY);
        setJoinError(failed.locked
          ? lockoutMessage(failed.retryAfterMs)
          : 'No group found with that code. Check the code and try again.');
      }
    } finally {
      setJoining(false);
    }
  }

  async function addMember(event) {
    event.preventDefault();
    if (!active || addingMember) return;
    const pages = Number(memberPages);
    const amount = Number(memberAmount);
    if (!memberName.trim()) { setMemberError('Enter the member name.'); return; }
    if (!Number.isInteger(pages) || pages < 1) { setMemberError('Pages must be at least 1.'); return; }
    if (!Number.isFinite(amount) || amount < 0 || amount > 100000) { setMemberError('Amount must be between ₹0 and ₹1,00,000.'); return; }
    if ((active.members || []).length >= MAX_GROUP_MEMBERS) { setMemberError('This group is full (50 members).'); return; }
    setAddingMember(true);
    setMemberError('');
    try {
      const members = [
        ...(active.members || []),
        { name: memberName.trim().slice(0, 80), pages, amount },
      ];
      await updateItem('groups', active.id, { members });
      setActive({ ...active, members });
      showToast('Member added to the split');
      setMemberName(''); setMemberPages(''); setMemberAmount('');
      load();
    } catch {
      setMemberError('Could not add the member. Please try again.');
    } finally {
      setAddingMember(false);
    }
  }

  const members = active?.members || [];
  const total = members.reduce((sum, m) => sum + (Number(m.amount) || 0), 0);

  return (
    <main className="section narrow">
      <h1>Group printing</h1>
      <p className="muted">
        Printing notes for the whole group? Create a group, share the code, and add each
        member's pages and amount so the bill split is clear for everyone.
      </p>
      {loadState === 'loading' && <Loading label="Loading groups…" compact />}
      {loadState === 'error' && (
        <p className="error" role="alert">Could not load saved groups. You can still create a new group below.</p>
      )}

      <div className="grid two">
        <form onSubmit={createGroup} className="form card" noValidate>
          <h3>Create a group</h3>
          <label>Group name<input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="CSE-A notes" maxLength="80" required /></label>
          <label>Your name<input value={yourName} onChange={(e) => setYourName(e.target.value)} maxLength="80" autoComplete="name" required /></label>
          <button className="btn primary" disabled={creating}>
            {creating ? 'Creating…' : 'Create group'}
          </button>
          {createError && <p className="error" role="alert">{createError}</p>}
        </form>
        <form onSubmit={joinGroup} className="form card" noValidate>
          <h3>Join with a code</h3>
          <label>Group code<input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="For example AB12CD34" maxLength="8" autoComplete="off" required /></label>
          <button className="btn" disabled={joining}>{joining ? 'Joining…' : 'Join group'}</button>
          {joinError && <p className="error" role="alert">{joinError}</p>}
        </form>
      </div>

      {active ? (
        <section className="card">
          <h3>{active.name}</h3>
          <p>Share this group code: <strong className="otp">{active.code}</strong></p>
          {members.length > 0 ? (
            <ul className="member-list">
              {members.map((m, i) => (
                <li key={i}>
                  <span>{m.name}{m.creator ? ' (creator)' : ''} · {m.pages} pages</span>
                  <span className="member-share">{formatRupees(m.amount)}</span>
                </li>
              ))}
              <li className="total-row"><span>Total</span><span className="member-share">{formatRupees(total)}</span></li>
            </ul>
          ) : (
            <EmptyState variant="group">No members yet. Add the first member below.</EmptyState>
          )}
          <form onSubmit={addMember} className="form" noValidate>
            <div className="form-row cols-2">
              <label className="span-2">Member name<input value={memberName} onChange={(e) => setMemberName(e.target.value)} maxLength="80" required /></label>
              <label>Pages<input type="number" min="1" step="1" value={memberPages} onChange={(e) => setMemberPages(e.target.value)} required /></label>
              <label>Amount (₹)<input type="number" min="0" step="1" value={memberAmount} onChange={(e) => setMemberAmount(e.target.value)} required /></label>
            </div>
            {memberError && <p className="error" role="alert">{memberError}</p>}
            <button className="btn" disabled={addingMember}>
              {addingMember ? 'Adding…' : 'Add member'}
            </button>
          </form>
        </section>
      ) : (
        loadState === 'ready' && groups.length === 0 && (
          <EmptyState variant="group">No groups yet. Create one above and share its code with your group.</EmptyState>
        )
      )}
    </main>
  );
}
