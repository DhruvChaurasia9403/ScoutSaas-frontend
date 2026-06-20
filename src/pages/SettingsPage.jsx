import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { api, MCP_URL } from '../lib/api';

function fmtDate(iso) {
  return iso ? new Date(iso).toLocaleDateString() : '—';
}

/** Slim workspace card. Team MANAGEMENT lives in the Admin console; here members just see the
 *  workspace + can leave, and managers get a shortcut to Admin. */
function WorkspaceCard() {
  const { activeOrg, subscription } = useSession();
  const navigate = useNavigate();
  const role = activeOrg?.role;
  const isManager = role === 'OWNER' || role === 'ADMIN';
  const multiSeat = (subscription?.seats || 1) > 1;
  const [error, setError] = useState(null);

  async function leave() {
    if (!window.confirm(`Leave ${activeOrg?.name || 'this workspace'}? You'll lose access until you're invited again.`)) return;
    try { await api.leaveWorkspace(activeOrg.organizationId); window.location.assign('/'); }
    catch (e) { setError(e.message); }
  }

  return (
    <section className="glass-panel rounded-2xl p-7">
      <h2 className="text-[16px] font-bold text-on-surface mb-1">Workspace</h2>
      <p className="text-sm text-outline mb-4">
        You're in <strong className="text-on-surface-variant">{activeOrg?.name || '—'}</strong>
        {subscription?.planName ? ` on the ${subscription.planName} plan` : ''} as <span className="uppercase font-mono text-[11px]">{role || 'member'}</span>.
      </p>
      {error && <p className="text-[13px] text-error mb-3">{error}</p>}
      <div className="flex items-center gap-3 flex-wrap">
        {isManager && multiSeat && (
          <Link to="/performance" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary transition">
            <span className="material-symbols-outlined text-[16px]">shield_person</span> Manage team in Admin
          </Link>
        )}
        {role && role !== 'OWNER' && (
          <button onClick={leave} className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-error/80 hover:text-error">
            <span className="material-symbols-outlined text-[16px]">logout</span> Leave workspace
          </button>
        )}
      </div>
    </section>
  );
}

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* */ }
      }}
      className="inline-flex items-center gap-1 text-[11px] font-mono text-primary hover:text-on-surface transition-colors"
    >
      <span className="material-symbols-outlined text-[14px]">{done ? 'check' : 'content_copy'}</span>
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function SettingsPage() {
  const { activeOrg, hasFeature, subscription } = useSession();
  const orgId = activeOrg?.organizationId;
  const apiEntitled = hasFeature('API');

  const [pats, setPats] = useState([]);
  const [name, setName] = useState('');
  const [scope, setScope] = useState('write');
  const [createdToken, setCreatedToken] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  function refresh() {
    api.listPats().then(setPats).catch(() => setPats([]));
  }

  useEffect(() => { refresh(); }, []);

  async function handleCreate() {
    if (!orgId || !name.trim()) { setError('Give the token a name.'); return; }
    setBusy(true);
    setError(null);
    setCreatedToken(null);
    try {
      const created = await api.createPat(orgId, name.trim(), scope);
      setCreatedToken(created.token);
      setName('');
      refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(patId) {
    try {
      await api.revokePat(patId);
      refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  const mcpSnippet = `{
  "mcpServers": {
    "veloraa": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer <your-token>" }
    }
  }
}`;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto relative grid-bg">
      <div className="fixed top-[-20%] left-[20%] w-[800px] h-[800px] bg-primary rounded-full blur-[150px] opacity-[0.05] pointer-events-none z-0 animate-glow-drift" />
      <div className="max-w-[900px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col gap-6 lg:gap-8 z-10 relative">

        <header>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-primary text-[22px]">settings</span>
            <span className="font-mono text-[11px] text-primary uppercase tracking-widest">Settings</span>
          </div>
          <h1 className="text-[26px] font-bold text-on-surface">Access &amp; integrations</h1>
        </header>

        {/* Workspace (team management lives in the Admin console) */}
        <WorkspaceCard />

        {/* PATs */}
        <section className="glass-panel-elevated rounded-2xl p-7">
          <h2 className="text-[16px] font-bold text-on-surface mb-1">Personal access tokens</h2>
          <p className="text-sm text-outline mb-5">
            Tokens authenticate the MCP server (and future API clients). Each is scoped to this organization and expires 90 days after it's created.
          </p>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 mb-4 glass-panel rounded-lg border border-[rgba(255,180,171,0.2)] text-error text-sm">
              <span className="material-symbols-outlined text-[16px]">error</span>{error}
            </div>
          )}

          {createdToken && (
            <div className="mb-5 p-4 glass-panel rounded-xl border border-[rgba(73,222,128,0.3)]">
              <div className="flex items-center gap-2 mb-2 text-[#49de80] text-sm font-semibold">
                <span className="material-symbols-outlined text-[18px]">key</span>
                Copy your token now — it won’t be shown again.
              </div>
              <div className="flex items-center justify-between gap-3 bg-surface-container-low rounded-lg px-3 py-2 font-mono text-xs text-on-surface break-all">
                <span>{createdToken}</span>
                <CopyButton text={createdToken} />
              </div>
            </div>
          )}

          {!apiEntitled ? (
            <div className="flex items-start gap-2.5 mb-6 px-4 py-3.5 rounded-xl border border-secondary/30 bg-secondary/10 text-secondary text-sm">
              <span className="material-symbols-outlined text-[18px] mt-px">workspace_premium</span>
              <span>
                API access (personal access tokens + the MCP server) is on the <strong>Scale</strong> plan
                {subscription?.planName ? ` — you're on ${subscription.planName}` : ''}. Upgrade to drive your lead engine from Claude or any API client.
                Tokens expire 90 days after creation.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 items-center mb-6">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Token name (e.g. Claude desktop)"
                className="flex-1 min-w-[200px] bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
              />
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
              >
                <option value="read">Read only</option>
                <option value="write">Read &amp; write</option>
              </select>
              <button
                onClick={handleCreate}
                disabled={busy}
                className="bg-primary-container hover:bg-primary text-white px-5 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40"
              >
                {busy ? 'Creating…' : 'Create token'}
              </button>
            </div>
          )}

          {pats.length === 0 ? (
            <p className="text-sm text-outline">No tokens yet.</p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {pats.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="text-sm text-on-surface">{p.name}</div>
                    <div className="text-[11px] text-outline font-mono">
                      {p.scopes.join(', ')} · created {fmtDate(p.createdAt)} · last used {fmtDate(p.lastUsedAt)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRevoke(p.id)}
                    className="text-outline hover:text-error transition-colors text-[11px] font-semibold uppercase tracking-widest"
                  >
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* MCP */}
        <section className="glass-panel rounded-2xl p-7">
          <h2 className="text-[16px] font-bold text-on-surface mb-1">Connect an AI agent (MCP)</h2>
          <p className="text-sm text-outline mb-4">
            Drive your lead engine from Claude or any MCP client. Create a <span className="text-on-surface">Read &amp; write</span> token
            above, then point your client at this server:
          </p>
          <div className="flex items-center justify-between gap-3 bg-surface-container-low rounded-lg px-3 py-2 font-mono text-xs text-on-surface mb-4">
            <span className="break-all">{MCP_URL}</span>
            <CopyButton text={MCP_URL} />
          </div>
          <div className="relative">
            <pre className="bg-surface-container-low rounded-lg p-4 text-[11px] text-on-surface-variant font-mono overflow-x-auto whitespace-pre">{mcpSnippet}</pre>
            <div className="absolute top-2 right-2"><CopyButton text={mcpSnippet} /></div>
          </div>
          <p className="text-[11px] text-outline mt-3">
            Tools: list_leads, get_dashboard, discover_leads, analyze_lead, generate_outreach — all run within this org.
          </p>
        </section>
      </div>
    </div>
  );
}
