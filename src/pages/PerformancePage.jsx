import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useSession } from '../context/SessionContext';
import { Spinner, EmptyState } from '../components/ui/index';
import { Reveal } from '../components/ui/motion';

const FUNNEL = [
  { key: 'discovered', label: 'Discovered', icon: 'travel_explore' },
  { key: 'analyzed', label: 'Analyzed', icon: 'auto_awesome' },
  { key: 'contacted', label: 'Contacted', icon: 'mail' },
  { key: 'replied', label: 'Replied', icon: 'mark_email_read' },
  { key: 'won', label: 'Won', icon: 'emoji_events' },
];

function Stat({ icon, label, value }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-outline mb-2">
        <span className="material-symbols-outlined text-[16px] text-primary">{icon}</span>
        {label}
      </div>
      <div className="text-[26px] font-extrabold text-on-surface leading-none">{value ?? 0}</div>
    </div>
  );
}

function Upsell({ planName }) {
  return (
    <div className="max-w-xl mx-auto mt-16 glass rounded-2xl p-8 text-center">
      <span className="material-symbols-outlined text-[40px] text-primary mb-3">groups</span>
      <h2 className="text-[20px] font-bold text-on-surface mb-2">The team Admin console is an Agency &amp; Scale feature</h2>
      <p className="text-[14px] text-on-surface-variant mb-5">
        Manage seats, set per-member credit caps, push messages to your team, and track who's driving results.
        {planName ? ` You're on ${planName}.` : ''}
      </p>
      <Link to="/settings" className="btn-primary inline-flex px-6 py-2.5 rounded-full text-[12px] font-semibold uppercase tracking-widest">
        Upgrade plan
      </Link>
    </div>
  );
}

/** Compose a small message and push it as an in-app notification to one member or the whole team. */
function NotifyModal({ orgId, target, onClose }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(0);
  const [error, setError] = useState(null);

  async function send() {
    if (!title.trim()) { setError('Add a title.'); return; }
    setBusy(true); setError(null);
    try {
      const r = await api.notifyTeam(orgId, { userId: target?.userId ?? null, title: title.trim(), message: message.trim() });
      setSent(r.notified ?? 1);
    } catch (e) { setError(e.message || 'Could not send.'); setBusy(false); }
  }

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={onClose}>
      <div className="w-full max-w-sm glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl p-7" onClick={(e) => e.stopPropagation()}>
        {sent > 0 ? (
          <div className="text-center py-3">
            <span className="material-symbols-outlined text-[40px] text-success mb-2">notifications_active</span>
            <h3 className="text-[16px] font-bold text-on-surface mb-1">Notification sent</h3>
            <p className="text-[13px] text-on-surface-variant mb-5">Delivered to {sent} {sent === 1 ? 'teammate' : 'teammates'}' notification center.</p>
            <button onClick={onClose} className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest">Done</button>
          </div>
        ) : (
          <>
            <h3 className="text-[16px] font-bold text-on-surface mb-1">
              {target ? `Notify ${target.name}` : 'Notify the whole team'}
            </h3>
            <p className="text-[12px] text-outline mb-4">Lands in their in-app notification bell (no email).</p>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title"
              className="w-full bg-surface border border-outline-variant rounded-xl px-3 py-2.5 text-[13px] text-on-surface placeholder:text-outline outline-none focus:border-primary mb-2" />
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message (optional)" rows={4}
              className="w-full bg-surface border border-outline-variant rounded-xl px-3 py-2.5 text-[13px] text-on-surface placeholder:text-outline outline-none focus:border-primary resize-y" />
            {error && <p className="text-[13px] text-error mt-2">{error}</p>}
            <div className="flex gap-2 justify-end mt-5">
              <button onClick={onClose} className="px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest glass-panel text-on-surface-variant hover:text-on-surface">Cancel</button>
              <button onClick={send} disabled={busy} className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40">{busy ? 'Sending…' : 'Send'}</button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Full member profile + management. Owner sees editable cap/name/role; admins can remove + notify. */
function MemberDialog({ orgId, member, me, isOwner, isManager, onClose, onChanged, onNotify }) {
  const [name, setName] = useState(member.name || '');
  const [busy, setBusy] = useState(false);
  const isSelf = member.userId === me?.id;
  const isOwnerRow = member.role === 'OWNER';

  async function act(fn) {
    setBusy(true);
    try { await fn(); onChanged(); } catch { /* ignore */ } finally { setBusy(false); }
  }

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={onClose}>
      <div className="w-full max-w-md glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl p-7 max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-5">
          <span className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-[#7C3AED] text-white flex items-center justify-center text-[18px] font-bold shrink-0">
            {(member.name || '?')[0]?.toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="text-[17px] font-bold text-on-surface truncate">{member.name}</div>
            <div className="text-[12px] text-outline truncate">{member.email} · {member.role}</div>
          </div>
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <Detail label="Emails sent" value={member.sent} />
          <Detail label="Replies" value={member.replied} />
          <Detail label="Reply rate" value={`${member.replyRatePct}%`} />
          <Detail label="Credits used (30d)" value={member.creditsUsed} />
          <Detail label="Credit cap" value={member.monthlyCap == null ? 'Unlimited' : `${member.monthlyCap} / 30d`} />
          <Detail
            label="Sending Gmail"
            value={member.gmailConnected ? member.gmailEmail : 'Not connected'}
            tone={member.gmailConnected ? 'ok' : 'muted'}
          />
        </div>

        {/* Owner/manager controls */}
        {isManager && (
          <div className="space-y-3 border-t border-outline-variant pt-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-widest text-outline mb-1.5">Display name (your label)</label>
              <div className="flex gap-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya — SDR"
                  className="flex-1 bg-surface border border-outline-variant rounded-lg px-3 py-2 text-[13px] text-on-surface focus:border-primary outline-none" />
                <button disabled={busy} onClick={() => act(() => api.setMemberName(orgId, member.userId, name))}
                  className="px-4 rounded-lg text-[12px] font-semibold glass-panel text-on-surface-variant hover:text-on-surface">Save</button>
              </div>
            </div>

            {isOwner && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] text-on-surface-variant">Credit cap (per 30 days)</span>
                <input type="number" min="0" defaultValue={member.monthlyCap ?? ''} placeholder="∞"
                  onBlur={(e) => { const v = e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0); if (String(member.monthlyCap ?? '') !== e.target.value) act(() => api.setMemberCap(orgId, member.userId, v)); }}
                  className="w-24 bg-surface border border-outline-variant rounded-lg px-2.5 py-1.5 text-[13px] font-mono text-right text-on-surface focus:border-primary outline-none" />
              </div>
            )}

            {isOwner && !isOwnerRow && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] text-on-surface-variant">Role</span>
                <select defaultValue={member.role === 'ADMIN' ? 'ADMIN' : 'MEMBER'}
                  onChange={(e) => act(() => api.changeMemberRole(orgId, member.userId, e.target.value))}
                  className="bg-surface border border-outline-variant rounded-lg px-2.5 py-1.5 text-[13px] text-on-surface focus:border-primary outline-none">
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button onClick={() => onNotify(member)} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest glass-panel text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[16px]">notifications</span> Notify
              </button>
              {!isOwnerRow && !isSelf && (
                <button
                  disabled={busy}
                  onClick={() => { if (window.confirm(`Remove ${member.name} from the workspace?`)) act(() => api.removeTeamMember(orgId, member.userId).then(onClose)); }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest border border-error/40 text-error hover:bg-error/10"
                >
                  <span className="material-symbols-outlined text-[16px]">person_remove</span> Remove
                </button>
              )}
            </div>
          </div>
        )}

        <button onClick={onClose} className="w-full mt-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant hover:text-on-surface">Close</button>
      </div>
    </div>,
    document.body,
  );
}

function Detail({ label, value, tone }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface p-3">
      <div className="text-[10px] font-mono uppercase tracking-wider text-outline mb-1">{label}</div>
      <div className={`text-[14px] font-semibold truncate ${tone === 'ok' ? 'text-success' : tone === 'muted' ? 'text-outline' : 'text-on-surface'}`}>{value}</div>
    </div>
  );
}

/** Seats, workspace rename, invite teammates, and pending invites — all team management lives here. */
function TeamManageCard({ orgId, team, isManager, workspaceName, onChanged, onRenamed }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('MEMBER');
  const [name, setName] = useState(workspaceName || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [inviteLink, setInviteLink] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { setName(workspaceName || ''); }, [workspaceName]);

  const [copiedInviteId, setCopiedInviteId] = useState(null);

  async function copyLink() {
    try { await navigator.clipboard.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
  }

  // Get a fresh shareable link for an EXISTING pending invite (rotates its token) and copy it.
  async function copyInviteLink(invite) {
    try {
      const { token } = await api.reissueInviteLink(orgId, invite.id);
      await navigator.clipboard.writeText(`${window.location.origin}/accept-invite?token=${token}`);
      setCopiedInviteId(invite.id);
      setTimeout(() => setCopiedInviteId(null), 1800);
    } catch { /* ignore */ }
  }

  const seatsUsed = team?.seatsUsed ?? 0;
  const seatsTotal = team?.seatsTotal ?? 0;
  const seatsFull = team && seatsUsed >= seatsTotal;
  const invites = team?.invites || [];

  async function invite(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true); setMsg(null); setInviteLink(null); setCopied(false);
    try {
      const res = await api.inviteTeammate(orgId, email.trim(), role);
      const link = res?.token ? `${window.location.origin}/accept-invite?token=${res.token}` : null;
      setInviteLink(link);
      setEmail('');
      setMsg({ ok: true, text: link ? 'Invite created. We emailed them — if it doesn’t arrive, copy this link and send it directly:' : 'Invite sent.' });
      onChanged();
    } catch (err) { setMsg({ ok: false, text: err.message }); } finally { setBusy(false); }
  }
  async function revoke(id) { try { await api.revokeInvite(orgId, id); onChanged(); } catch { /* ignore */ } }
  async function rename(e) {
    e.preventDefault();
    if (!name.trim() || name.trim() === workspaceName) return;
    try { await api.renameWorkspace(orgId, name.trim()); await onRenamed?.(); setMsg({ ok: true, text: 'Workspace renamed.' }); }
    catch (err) { setMsg({ ok: false, text: err.message }); }
  }

  return (
    <div className="glass rounded-2xl p-5 mb-4">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-[15px] font-bold text-on-surface">Workspace &amp; seats</h2>
        <span className={`font-mono text-[11px] px-2 py-0.5 rounded-full border ${seatsFull ? 'text-secondary border-secondary/30 bg-secondary/10' : 'text-on-surface-variant border-outline-variant'}`}>
          {seatsUsed} / {seatsTotal} seats
        </span>
      </div>

      {isManager && (
        <form onSubmit={rename} className="flex flex-wrap gap-2 items-center mb-4">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Workspace name"
            className="flex-1 min-w-[200px] bg-surface border border-outline-variant rounded-lg px-3 py-2 text-[13px] text-on-surface focus:border-primary outline-none" />
          <button type="submit" disabled={!name.trim() || name.trim() === workspaceName}
            className="px-4 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-widest border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-primary disabled:opacity-40">Rename</button>
        </form>
      )}

      {isManager && (
        seatsFull ? (
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl border border-secondary/30 bg-secondary/10 text-secondary text-[13px]">
            <span className="material-symbols-outlined text-[18px] mt-px">workspace_premium</span>
            <span>All {seatsTotal} seats are used. Remove a member or upgrade your plan to add more.</span>
          </div>
        ) : (
          <form onSubmit={invite} className="flex flex-wrap gap-2 items-center">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@company.com"
              className="flex-1 min-w-[200px] bg-surface border border-outline-variant rounded-lg px-3 py-2 text-[13px] text-on-surface focus:border-primary outline-none" />
            <select value={role} onChange={(e) => setRole(e.target.value)}
              className="bg-surface border border-outline-variant rounded-lg px-3 py-2 text-[13px] text-on-surface focus:border-primary outline-none">
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button type="submit" disabled={busy}
              className="btn-primary px-5 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40">{busy ? 'Inviting…' : 'Invite'}</button>
          </form>
        )
      )}

      {msg && <p className={`text-[12px] mt-2 ${msg.ok ? 'text-success' : 'text-error'}`}>{msg.text}</p>}
      {inviteLink && (
        <div className="mt-2 flex items-center gap-2 bg-surface border border-outline-variant rounded-lg px-3 py-2">
          <span className="material-symbols-outlined text-[16px] text-primary shrink-0">link</span>
          <span className="text-[12px] text-on-surface-variant font-mono truncate flex-1">{inviteLink}</span>
          <button onClick={copyLink} className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-primary hover:underline">
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      {invites.length > 0 && (
        <div className="mt-4">
          <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-1.5">Pending invites</div>
          <ul className="divide-y divide-outline-variant/60">
            {invites.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-2 gap-3">
                <span className="text-[13px] text-on-surface-variant truncate">{i.email} · <span className="uppercase text-[11px]">{i.role}</span></span>
                {isManager && (
                  <div className="flex items-center gap-3 shrink-0">
                    <button onClick={() => copyInviteLink(i)} className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-primary hover:underline">
                      <span className="material-symbols-outlined text-[14px]">link</span>{copiedInviteId === i.id ? 'Copied' : 'Copy link'}
                    </button>
                    <button onClick={() => revoke(i.id)} className="text-[11px] font-semibold uppercase tracking-wider text-outline hover:text-error">Revoke</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function PerformancePage() {
  const { activeOrg, subscription, user, refresh } = useSession();
  const orgId = activeOrg?.organizationId;
  const entitled = (subscription?.seats || 1) > 1; // team console = any multi-seat plan (Pro+)
  const role = activeOrg?.role;
  const isOwner = role === 'OWNER';
  const isManager = role === 'OWNER' || role === 'ADMIN';
  const [data, setData] = useState(null);
  const [team, setTeam] = useState(null); // seats + pending invites (from getTeam)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notifyTarget, setNotifyTarget] = useState(undefined); // undefined = closed; null = whole team; member = one

  const load = useCallback(async () => {
    if (!orgId || !entitled) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const [perf, t] = await Promise.all([api.teamPerformance(orgId), api.getTeam(orgId).catch(() => null)]);
      setData(perf);
      setTeam(t);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [orgId, entitled]);

  useEffect(() => { load(); }, [load]);

  const funnel = data?.dashboard?.funnel;
  const members = data?.members || [];
  // Keep the open dialog's data fresh after an edit.
  const selectedLive = selected ? members.find((m) => m.userId === selected.userId) || selected : null;

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-7 lg:py-10">
        <Reveal as="header" className="mb-6">
          <div className="inline-flex items-center gap-2 mb-3 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
            <span className="material-symbols-outlined text-primary text-[15px]">shield_person</span>
            Admin · {subscription?.planName || 'Team'}
          </div>
          <h1 className="text-[28px] sm:text-[34px] font-extrabold text-on-surface tracking-[-0.02em] leading-[1.05]">
            Run your <span className="text-primary">team.</span>
          </h1>
          <p className="text-[15px] text-on-surface-variant mt-2 max-w-xl leading-relaxed">
            Track performance, set per-member credit caps, push messages, and manage seats. Tap a member for full details.
          </p>
        </Reveal>

        {!entitled ? (
          <Upsell planName={subscription?.planName} />
        ) : loading ? (
          <div className="flex justify-center py-24"><Spinner size={40} /></div>
        ) : error ? (
          <div className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-error/30 bg-error/10 text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>{error}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
              {FUNNEL.map((s) => <Stat key={s.key} icon={s.icon} label={s.label} value={funnel?.[s.key]} />)}
            </div>

            <TeamManageCard
              orgId={orgId} team={team} isManager={isManager}
              workspaceName={activeOrg?.name} onChanged={load} onRenamed={refresh}
            />

            <div className="glass rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between gap-3 flex-wrap">
                <h2 className="text-[15px] font-bold text-on-surface">Team members</h2>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-outline uppercase tracking-wider">{members.length} seats</span>
                  {isManager && (
                    <button onClick={() => setNotifyTarget(null)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary transition">
                      <span className="material-symbols-outlined text-[15px]">campaign</span> Notify team
                    </button>
                  )}
                </div>
              </div>
              {members.length === 0 ? (
                <EmptyState icon="group" title="No teammates yet">Invite teammates from the Workspace &amp; seats panel above.</EmptyState>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="text-[11px] font-mono uppercase tracking-wider text-outline border-b border-outline-variant">
                        <th className="text-left font-medium px-5 py-2.5">Member</th>
                        <th className="text-left font-medium px-3 py-2.5">Gmail</th>
                        <th className="text-right font-medium px-3 py-2.5">Sent</th>
                        <th className="text-right font-medium px-3 py-2.5">Replied</th>
                        <th className="text-right font-medium px-3 py-2.5">Credits (30d)</th>
                        <th className="text-right font-medium px-5 py-2.5">Cap</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.userId} onClick={() => setSelected(m)}
                          className="border-b border-outline-variant/50 hover:bg-surface-container transition-colors cursor-pointer">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-[#7C3AED] text-white flex items-center justify-center text-[12px] font-bold shrink-0">
                                {(m.name || '?')[0]?.toUpperCase()}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-on-surface font-medium truncate max-w-[200px]">{m.name}</span>
                                <span className="block text-[11px] text-outline uppercase tracking-wider">{m.role}</span>
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            {m.gmailConnected ? (
                              <span className="inline-flex items-center gap-1 text-[12px] text-success" title={m.gmailEmail}>
                                <span className="material-symbols-outlined text-[14px]">mark_email_read</span>
                                <span className="truncate max-w-[160px]">{m.gmailEmail}</span>
                              </span>
                            ) : (
                              <span className="text-[12px] text-outline">—</span>
                            )}
                          </td>
                          <td className="text-right px-3 py-3 font-mono text-on-surface">{m.sent}</td>
                          <td className="text-right px-3 py-3 font-mono text-success">{m.replied}</td>
                          <td className="text-right px-3 py-3 font-mono text-secondary">{m.creditsUsed}</td>
                          <td className="text-right px-5 py-3 font-mono text-on-surface-variant">{m.monthlyCap ?? '∞'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            {isManager && <p className="text-[12px] text-outline mt-3">Tap any member to set their credit cap, rename, change role, message them, or remove them.</p>}
          </>
        )}
      </div>

      {selectedLive && (
        <MemberDialog
          orgId={orgId} member={selectedLive} me={user} isOwner={isOwner} isManager={isManager}
          onClose={() => setSelected(null)} onChanged={load} onNotify={(m) => setNotifyTarget(m)}
        />
      )}
      {notifyTarget !== undefined && (
        <NotifyModal orgId={orgId} target={notifyTarget} onClose={() => setNotifyTarget(undefined)} />
      )}
    </div>
  );
}
