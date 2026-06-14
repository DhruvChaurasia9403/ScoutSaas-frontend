import { Link } from 'react-router-dom';
import DocPage, { Section, Bullet } from '../components/legal/DocPage';

export default function PrivacyPage() {
  return (
    <DocPage icon="shield_lock" title="Privacy Policy" updated="June 2026">
      <Section>
        <p>
          This policy explains what ScoutSaaS collects, why, and your choices. We aim to collect the minimum
          needed to run the Service.
        </p>
      </Section>

      <Section title="What we collect">
        <ul className="flex flex-col gap-1.5">
          <Bullet><strong>Account:</strong> your name and email (and Google profile basics if you sign in with Google).</Bullet>
          <Bullet><strong>Authentication:</strong> a hashed password (if you set one), and rotating session tokens stored as a hashed value + an HttpOnly cookie.</Bullet>
          <Bullet><strong>Approximate location (optional):</strong> if enabled, we derive a coarse, city‑level location from your sign‑in IP to show platform activity. We store only the approximate place — <strong>never your raw IP</strong> — and only with a lawful basis/consent.</Bullet>
          <Bullet><strong>Gmail connection:</strong> if you connect Gmail, OAuth tokens are stored <strong>encrypted at rest</strong> and used only to send/read messages on your behalf. We never sell or mine your mailbox.</Bullet>
          <Bullet><strong>Lead data:</strong> public business information (name, category, public phone/email/website) from OpenStreetMap.</Bullet>
          <Bullet><strong>Usage & payments:</strong> in‑app activity, and payment metadata via our processor (we don't store card numbers).</Bullet>
        </ul>
      </Section>

      <Section title="How we use it">
        <p>
          To provide and secure the Service, run searches/audits/outreach you request, send transactional
          emails (verification, password reset, receipts), prevent abuse, and meet legal obligations. We do
          not sell your personal data.
        </p>
      </Section>

      <Section title="Service providers (sub‑processors)">
        <ul className="flex flex-col gap-1.5">
          <Bullet><strong>Google</strong> — sign‑in and Gmail sending/reading on your behalf.</Bullet>
          <Bullet><strong>Google Gemini</strong> — generating audits and outreach drafts.</Bullet>
          <Bullet><strong>Resend</strong> — sending our transactional emails.</Bullet>
          <Bullet><strong>Razorpay</strong> — payment processing (when enabled).</Bullet>
          <Bullet><strong>Neon, Render, Vercel</strong> — database and application hosting.</Bullet>
          <Bullet><strong>OpenStreetMap / Nominatim / Overpass</strong> — public business and place data.</Bullet>
        </ul>
      </Section>

      <Section title="Cookies">
        <p>
          We use a single essential, HttpOnly cookie to keep you signed in (the refresh token). We don't use
          advertising or cross‑site tracking cookies.
        </p>
      </Section>

      <Section title="Retention & your rights">
        <p>
          We keep your data while your account is active. You can <strong>export</strong> your data or
          <strong> delete your account</strong> anytime from your profile — deletion anonymizes your personal
          data and ends your sessions. Depending on your region (e.g. EU GDPR, India DPDP), you may also have
          rights to access, correct, or restrict processing.
        </p>
        <p>
          See <Link to="/guide" className="text-primary hover:underline">the guide</Link> for how to manage
          your account.
        </p>
      </Section>

      <Section title="Security & transfers">
        <p>
          Passwords are hashed (BCrypt); session and OAuth tokens are hashed or encrypted at rest; traffic is
          served over HTTPS. Data may be processed in regions where our providers operate. No method is 100%
          secure, but we work to protect your data.
        </p>
      </Section>

      <Section title="Children & contact">
        <p>
          The Service is for business use by adults (18+) and not directed at children. Privacy questions?
          Contact us at the email on our site.
        </p>
        <p className="text-[12px] text-outline mt-2">
          This document is a plain‑language template provided for convenience and is not legal advice. Please
          have it reviewed by a qualified professional before relying on it commercially.
        </p>
      </Section>
    </DocPage>
  );
}
