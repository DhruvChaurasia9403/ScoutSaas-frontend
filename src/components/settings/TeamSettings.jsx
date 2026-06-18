import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';

const ROLE_LABEL = { OWNER: 'Owner', ADMIN: 'Admin', MEMBER: 'Member' };

/**
 * Team management: current members, pending invites, and an invite form bounded by the plan's
 * seats. Owners/admins can invite + remove; everyone sees the roster. Seats come from the plan,
 * so a full team nudges an upgrade.
 */
export default function TeamSettings() {
  const { activeOrg, user, refresh, setActiveOrg } = useSession();
  const orgId = activeOrg?.organizationId;
  const navigate = useNavigate();

  const [team, setTeam] = useState(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('MEMBER');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    if (!orgId) return;
    api.getTeam(orgId).then(setTeam).catch((e) => setError(e.message));
  }, [orgId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setName(activeOrg?.name || ''); }, [activeOrg?.organizationId, activeOrg?.name]);

  const myRole = team?.members?.find((m) => m.userId === user?.id)?.role;
  const isOwner = myRole === 'OWNER';
  const canManage = isOwner || myRole === 'ADMIN';
  const seatsFull = team && team.seatsUsed >= team.seatsTotal;

  async function rename(e) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (!name.trim() || name.trim() === activeOrg?.name) return;
    try {
      await api.renameWorkspace(orgId, name.trim());
      await refresh?.(); // updates the name in the sidebar + everywhere
      setNotice('Workspace renamed.');
    } catch (err) { setError(err.message); }
  }

  async function changeRole(userId, newRole) {
    setError(null);
    try { setTeam(await api.changeMemberRole(orgId, userId, newRole)); } catch (err) { setError(err.message); }
  }

  async function leave() {
    if (!window.confirm(`Leave ${activeOrg?.name || 'this workspace'}? You'll lose access until you're invited again.`)) return;
    try {
      await api.leaveWorkspace(orgId);
      await refresh?.();
      navigate('/');
    } catch (err) { setError(err.message); }
  }

  async function invite(e) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (!email.trim()) { setError('Enter an email to invite.'); return; }
    setBusy(true);
    try {
      const updated = await api.inviteTeammate(orgId, email.trim(), role);
      setTeam(updated);
      setEmail('');
      setNotice('Invitation sent — they’ll get an email with a link to join.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function revoke(inviteId) {
    try { setTeam(await api.revokeInvite(orgId, inviteId)); } catch (err) { setError(err.message); }
  }
  async function remove(userId) {
    if (!window.confirm('Remove this member from the organization?')) return;
    try { setTeam(await api.removeTeamMember(orgId, userId)); } catch (err) { setError(err.message); }
  }

  return (
    <section className="glass-panel rounded-2xl p-7">
      <div className="flex items-start justify-between gap-3 mb-1 flex-wrap">
        <h2 className="text-[16px] font-bold text-on-surface">Team</h2>
        {team && (
          <span className={`font-mono text-[11px] px-2 py-0.5 rounded-full border ${seatsFull ? 'text-secondary border-secondary/30 bg-secondary/10' : 'text-on-surface-variant border-outline-variant'}`}>
            {team.seatsUsed} / {team.seatsTotal} seats
          </span>
        )}
      </div>
      <p className="text-sm text-outline mb-5">Invite teammates to collaborate in this workspace. Seats are set by your plan.</p>

      {/* Workspace name (managers) */}
      {canManage && (
        <form onSubmit={rename} className="flex flex-wrap gap-2 items-center mb-5">
          <label className="text-[11px] font-mono uppercase tracking-wider text-outline w-full sm:w-auto">Workspace name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            className="flex-1 min-w-[200px] bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
          />
          <button type="submit" disabled={!name.trim() || name.trim() === activeOrg?.name}
            className="px-4 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-widest border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-primary disabled:opacity-40 transition-all">
            Save
          </button>
        </form>
      )}

      {error && (
        <div className="flex items-center gap-2 px-3 py-2 mb-4 glass-panel rounded-lg border border-[rgba(255,180,171,0.2)] text-error text-sm">
          <span className="material-symbols-outlined text-[16px]">error</span>{error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 px-3 py-2 mb-4 glass-panel rounded-lg border border-[rgba(73,222,128,0.3)] text-success text-sm">
          <span className="material-symbols-outlined text-[16px]">check_circle</span>{notice}
        </div>
      )}

      {/* Invite form (managers only) */}
      {canManage && (
        seatsFull ? (
          <div className="flex items-start gap-2.5 mb-6 px-4 py-3 rounded-xl border border-secondary/30 bg-secondary/10 text-secondary text-sm">
            <span className="material-symbols-outlined text-[18px] mt-px">workspace_premium</span>
            <span>All {team.seatsTotal} seats are used. Remove a member or upgrade your plan to add more teammates.</span>
          </div>
        ) : (
          <form onSubmit={invite} className="flex flex-wrap gap-2 items-center mb-6">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="flex-1 min-w-[200px] bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
            >
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button type="submit" disabled={busy}
              className="bg-primary-container hover:bg-primary text-white px-5 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40">
              {busy ? 'Inviting…' : 'Invite'}
            </button>
          </form>
        )
      )}

      {/* Members */}
      <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">Members</div>
      <ul className="divide-y divide-outline-variant mb-5">
        {(team?.members || []).map((m) => (
          <li key={m.userId} className="flex items-center justify-between py-3 gap-3">
            <div className="min-w-0">
              <div className="text-sm text-on-surface truncate">{m.email}{m.userId === user?.id ? ' (you)' : ''}</div>
              {(!isOwner || m.owner || m.userId === user?.id) && (
                <div className="text-[11px] text-outline font-mono uppercase">{ROLE_LABEL[m.role] || m.role}</div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {/* Owner can promote/demote other (non-owner) members. */}
              {isOwner && !m.owner && m.userId !== user?.id && (
                <select
                  value={m.role}
                  onChange={(e) => changeRole(m.userId, e.target.value)}
                  className="bg-surface-container-low border border-outline-variant rounded-lg px-2 py-1 text-[12px] text-on-surface focus:border-primary outline-none"
                >
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
              )}
              {canManage && !m.owner && m.userId !== user?.id && (
                <button onClick={() => remove(m.userId)}
                  className="text-outline hover:text-error transition-colors text-[11px] font-semibold uppercase tracking-widest">
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {/* Pending invites */}
      {(team?.invites || []).length > 0 && (
        <>
          <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">Pending invites</div>
          <ul className="divide-y divide-outline-variant">
            {team.invites.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-3 gap-3">
                <div className="min-w-0">
                  <div className="text-sm text-on-surface-variant truncate">{i.email}</div>
                  <div className="text-[11px] text-outline font-mono uppercase">{ROLE_LABEL[i.role] || i.role} · invited</div>
                </div>
                {canManage && (
                  <button onClick={() => revoke(i.id)}
                    className="text-outline hover:text-error transition-colors text-[11px] font-semibold uppercase tracking-widest shrink-0">
                    Revoke
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Leave — available to any member who isn't the owner. */}
      {myRole && !isOwner && (
        <div className="mt-5 pt-4 border-t border-outline-variant">
          <button onClick={leave}
            className="text-[12px] font-semibold text-error/80 hover:text-error inline-flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]">logout</span> Leave workspace
          </button>
        </div>
      )}
    </section>
  );
}
