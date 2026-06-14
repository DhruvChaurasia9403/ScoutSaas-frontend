import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';

const RZP_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

// Load Razorpay Checkout once, lazily.
let rzpPromise = null;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true);
  if (rzpPromise) return rzpPromise;
  rzpPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = RZP_SCRIPT;
    script.onload = () => resolve(true);
    script.onerror = () => {
      rzpPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return rzpPromise;
}

function formatAmount(amountMinor, currency) {
  const major = amountMinor / 100;
  if (currency === 'INR') return `₹${major.toLocaleString('en-IN')}`;
  return `${major.toLocaleString()} ${currency}`;
}

export default function BuyCreditsModal({ open, onClose }) {
  const { activeOrg, user, refreshCredits } = useSession();
  const orgId = activeOrg?.organizationId;

  const [packs, setPacks] = useState(null);
  const [busyPack, setBusyPack] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSuccess(null);
    setBusyPack(null);
    setPacks(null);
    api.listPacks().then(setPacks).catch((e) => setError(e.message));
  }, [open]);

  async function handleBuy(pack) {
    if (!orgId || busyPack) return;
    setBusyPack(pack.code);
    setError(null);
    try {
      const ready = await loadRazorpay();
      if (!ready) throw new Error('Could not load the payment window. Check your connection and retry.');

      const order = await api.createOrder(orgId, pack.code);
      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amountMinor,
        currency: order.currency,
        name: 'ScoutSaaS',
        description: `${order.credits} credits — ${pack.label}`,
        prefill: { name: user?.name || '', email: user?.email || '' },
        theme: { color: '#494bd6' },
        handler: async (resp) => {
          try {
            const result = await api.verifyPayment(orgId, {
              orderId: resp.razorpay_order_id,
              paymentId: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
            });
            await refreshCredits();
            setSuccess(`${result.creditsGranted} credits added — you now have ${result.balance}.`);
          } catch (e) {
            setError(e.message || 'We could not confirm your payment. It will reconcile shortly.');
          } finally {
            setBusyPack(null);
          }
        },
        modal: { ondismiss: () => setBusyPack(null) },
      });
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. No credits were charged.');
        setBusyPack(null);
      });
      rzp.open();
    } catch (e) {
      setError(e.message);
      setBusyPack(null);
    }
  }

  if (!open) return null;

  // Portal to <body>: rendered from the sidebar <nav> (which has backdrop-blur), and an
  // ancestor filter makes position:fixed resolve to that ancestor instead of the viewport.
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg glass-panel-elevated bg-[rgba(10,10,10,0.92)] border border-[rgba(255,255,255,0.1)] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-7 py-6 border-b border-[rgba(255,255,255,0.08)] flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-56 h-56 bg-primary blur-[80px] opacity-10 rounded-full pointer-events-none" />
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-secondary text-[20px]">bolt</span>
              <span className="font-mono text-[11px] text-secondary uppercase tracking-widest">Credits</span>
            </div>
            <h2 className="text-[20px] font-bold text-on-surface">Top up your balance</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full glass-panel flex items-center justify-center hover:bg-[rgba(255,255,255,0.1)] transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-7">
          {success ? (
            <div className="flex flex-col items-center text-center py-6 gap-3">
              <span className="material-symbols-outlined text-[#49de80] text-[44px]">check_circle</span>
              <p className="text-on-surface text-sm">{success}</p>
              <button
                onClick={onClose}
                className="mt-2 bg-inverse-primary hover:bg-primary-container text-white px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest transition-all"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-center gap-3 px-4 py-3 mb-4 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <span>{error}</span>
                </div>
              )}

              {packs == null && !error && (
                <p className="text-outline text-sm py-6 text-center">Loading packs…</p>
              )}

              <div className="grid gap-3">
                {(packs || []).map((pack) => (
                  <button
                    key={pack.code}
                    onClick={() => handleBuy(pack)}
                    disabled={Boolean(busyPack)}
                    className="group flex items-center justify-between gap-4 px-5 py-4 glass-panel rounded-xl border border-[rgba(255,255,255,0.06)] hover:border-primary text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div>
                      <div className="text-on-surface font-semibold">{pack.label}</div>
                      <div className="text-sm text-outline mt-0.5">
                        <span className="text-secondary font-mono">{pack.credits}</span> credits
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-on-surface font-bold text-lg">
                        {formatAmount(pack.amountMinor, pack.currency)}
                      </span>
                      <span className={`material-symbols-outlined text-primary text-[20px] ${busyPack === pack.code ? 'animate-spin' : ''}`}>
                        {busyPack === pack.code ? 'progress_activity' : 'arrow_forward'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-outline mt-5 flex items-center gap-1.5 justify-center">
                <span className="material-symbols-outlined text-[14px]">lock</span>
                Secure payment via Razorpay. Credits never expire for 12 months.
              </p>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
