import DocPage, { Section } from '../components/legal/DocPage';

const STEPS = [
  {
    n: '01',
    icon: 'login',
    title: 'Create your account',
    body: 'Sign in with Google, or sign up with an email + password and click the verification link we email you. New accounts get starter credits automatically.',
  },
  {
    n: '02',
    icon: 'mail',
    title: 'Connect your Gmail',
    body: 'In Profile → Email sending, connect your Gmail. Outreach is sent from your own address, signed with your name — so replies come straight to you.',
  },
  {
    n: '03',
    icon: 'travel_explore',
    title: 'Run the engine',
    body: 'Pick a city and one or more niches, then Run. Each run returns up to 20 contactable, fairly‑distributed businesses and costs a small number of credits (an empty run is refunded).',
  },
  {
    n: '04',
    icon: 'auto_awesome',
    title: 'Audit a lead',
    body: 'Open a lead and run the AI audit. You get a digital‑health score and concrete gaps (no HTTPS, no mobile viewport, weak SEO, etc.) you can fix and sell against.',
  },
  {
    n: '05',
    icon: 'send',
    title: 'Generate & send outreach',
    body: 'Generate a grounded draft that references the real gaps and signs off with your name. Review and edit it, then send from your Gmail in one click.',
  },
  {
    n: '06',
    icon: 'view_kanban',
    title: 'Track & follow up',
    body: 'Move leads through the pipeline, watch replies in the inbox, and let timed follow‑ups run until a lead responds.',
  },
];

export default function GuidePage() {
  return (
    <DocPage icon="menu_book" title="How to use ScoutSaaS" updated="June 2026">
      <Section>
        <p>
          ScoutSaaS turns a cold city into warm clients in six steps. Here's the full flow, start to finish.
        </p>
      </Section>

      <div className="flex flex-col gap-4">
        {STEPS.map((s) => (
          <div key={s.n} className="glass rounded-2xl p-6 flex gap-5 items-start">
            <div className="text-gradient text-[28px] font-extrabold leading-none shrink-0 w-12">{s.n}</div>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="material-symbols-outlined text-primary text-[20px]">{s.icon}</span>
                <h3 className="text-[16px] font-bold text-on-surface">{s.title}</h3>
              </div>
              <p className="text-[14px] text-on-surface-variant leading-relaxed">{s.body}</p>
            </div>
          </div>
        ))}
      </div>

      <Section title="How credits work">
        <p>
          Credits are spent on searches and AI actions (audits, outreach drafts). A search that finds no new
          leads is refunded automatically, and re‑running the same exhausted city is short‑circuited so you're
          never charged for nothing. Top up anytime from the billing screen.
        </p>
      </Section>

      <Section title="Tips for better results">
        <ul className="flex flex-col gap-1.5 list-disc pl-5">
          <li>Target a tight niche + city combo — specificity makes the audit and outreach sharper.</li>
          <li>Always skim the AI draft before sending; you're the sender, so make it sound like you.</li>
          <li>Keep volume reasonable and honor opt‑outs — it protects your domain and your reputation.</li>
        </ul>
      </Section>

      <Section title="Managing your account">
        <p>
          From <strong>Profile</strong> you can set your display name, change your password, download your
          data, and delete your account. Deleting anonymizes your data and signs you out everywhere.
        </p>
      </Section>
    </DocPage>
  );
}
