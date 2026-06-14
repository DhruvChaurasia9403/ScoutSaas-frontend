import DocPage, { Section, Bullet } from '../components/legal/DocPage';

export default function TermsPage() {
  return (
    <DocPage icon="gavel" title="Terms of Service" updated="June 2026">
      <Section>
        <p>
          These Terms govern your use of ScoutSaaS (the "Service") — a B2B lead engine that helps
          freelancers and agencies find local businesses, audit their web presence, and reach out. By
          creating an account or using the Service, you agree to these Terms. If you don't agree, don't
          use the Service.
        </p>
      </Section>

      <Section title="1. The Service">
        <p>ScoutSaaS lets you:</p>
        <ul className="flex flex-col gap-1.5">
          <Bullet>Discover contactable local businesses by city and niche, sourced from public OpenStreetMap data.</Bullet>
          <Bullet>Run an AI "digital health" audit (powered by Google Gemini) that scores a business's web presence.</Bullet>
          <Bullet>Generate outreach drafts and send them <strong>from your own connected Gmail account</strong>.</Bullet>
          <Bullet>Track leads through a lightweight CRM and timed follow-ups.</Bullet>
        </ul>
      </Section>

      <Section title="2. Your account">
        <p>
          You must provide accurate information, keep your credentials secure, and are responsible for all
          activity under your account. You must be at least 18 and able to form a binding contract. One
          person/entity per account unless we agree otherwise.
        </p>
      </Section>

      <Section title="3. Credits & billing">
        <ul className="flex flex-col gap-1.5">
          <Bullet>The Service runs on prepaid <strong>credits</strong>. Searches and AI actions consume credits at the rates shown in‑app.</Bullet>
          <Bullet>A search that returns no new leads is automatically refunded.</Bullet>
          <Bullet>Purchased credits are non‑refundable except where required by law, and may expire as stated at purchase.</Bullet>
          <Bullet>Payments (when enabled) are processed by Razorpay; we don't store your card details.</Bullet>
        </ul>
      </Section>

      <Section title="4. Acceptable use & your outreach responsibilities">
        <p>
          You send outreach from <strong>your own</strong> email account, so <strong>you are the sender and
          you are responsible</strong> for it. You agree that you will:
        </p>
        <ul className="flex flex-col gap-1.5">
          <Bullet>Comply with all applicable anti‑spam and privacy laws for every recipient — including CAN‑SPAM (US), GDPR/ePrivacy (EU/UK), and India's DPDP Act.</Bullet>
          <Bullet>Have a lawful basis to contact each business, send only relevant B2B messages, identify yourself truthfully, and honor opt‑out/unsubscribe requests promptly.</Bullet>
          <Bullet>Not use the Service for spam, harassment, deception, scraping beyond intended use, or anything unlawful.</Bullet>
        </ul>
        <p>We may suspend accounts that abuse the Service or the shared lead pool.</p>
      </Section>

      <Section title="5. AI & data accuracy">
        <p>
          Lead data comes from third‑party public sources and may be incomplete or out of date. AI audits
          and drafts are generated automatically and <strong>may be inaccurate</strong> — review everything
          before you rely on or send it. The Service is a tool; we don't guarantee leads, replies, or results.
        </p>
      </Section>

      <Section title="6. Availability, changes & termination">
        <p>
          We may update, suspend, or discontinue features, and may revise these Terms; material changes will
          be notified in‑app or by email. You can stop using and delete your account at any time from your
          profile. We may suspend or terminate accounts that violate these Terms.
        </p>
      </Section>

      <Section title="7. Disclaimers & liability">
        <p>
          The Service is provided "as is" without warranties of any kind. To the maximum extent permitted by
          law, ScoutSaaS is not liable for indirect or consequential damages, and our total liability is
          limited to the amount you paid us in the 3 months before the claim. You agree to indemnify us
          against claims arising from your outreach or misuse of the Service.
        </p>
      </Section>

      <Section title="8. Governing law & contact">
        <p>
          These Terms are governed by the laws of India. Questions? Contact us at the email on our site.
        </p>
        <p className="text-[12px] text-outline mt-2">
          This document is a plain‑language template provided for convenience and is not legal advice. Please
          have it reviewed by a qualified lawyer before relying on it commercially.
        </p>
      </Section>
    </DocPage>
  );
}
