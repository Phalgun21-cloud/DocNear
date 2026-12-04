import { Link } from 'react-router-dom';
import { LifeBuoy, Mail, Siren, Stethoscope, UserRound } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';
import { env } from '../lib/env';
import { ACCOUNT_FAQ, DOCTOR_FAQ, PATIENT_FAQ } from '../lib/faq';
import { Accordion } from '../components/Accordion';
import { PageHeader } from '../components/fx';

export default function Help() {
  usePageTitle('Help centre');
  const sections = [
    { id: 'patients', title: 'For patients', icon: UserRound, items: PATIENT_FAQ },
    { id: 'doctors', title: 'For doctors', icon: Stethoscope, items: DOCTOR_FAQ },
    { id: 'account', title: 'Account & security', icon: LifeBuoy, items: ACCOUNT_FAQ },
  ];

  return (
    <div>
      <PageHeader title="Help centre" description="Answers to common questions about booking, running your practice and managing your account." />

      <div className="mb-8 flex items-start gap-3 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-[13.5px] text-danger-text">
        <Siren className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <span className="font-semibold">Medical emergency?</span> DocNear is not for emergencies. Call your local emergency number or go to the nearest emergency department.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[200px_1fr]">
        <nav className="hidden lg:block" aria-label="Help topics">
          <ul className="sticky top-24 space-y-0.5">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-fg-2 transition-colors hover:bg-subtle hover:text-fg">
                  <s.icon className="h-4 w-4 text-muted" /> {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-10">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-fg">
                <s.icon className="h-4 w-4 text-accent-text" /> {s.title}
              </h2>
              <Accordion items={s.items} />
            </section>
          ))}

          <section className="rounded-lg border border-line bg-panel p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-fg">
              <Mail className="h-4 w-4 text-accent-text" /> Still need help?
            </h2>
            {env.supportEmail ? (
              <p className="mt-1 text-[13.5px] text-muted">
                E-mail us at{' '}
                <a href={`mailto:${env.supportEmail}`} className="font-medium text-accent-text hover:underline">
                  {env.supportEmail}
                </a>{' '}
                and we’ll get back to you.
              </p>
            ) : (
              <p className="mt-1 text-[13.5px] text-muted">Contact the team that operates this DocNear service.</p>
            )}
            <p className="mt-3 text-[13px] text-muted">
              Read our{' '}
              <Link to="/privacy" className="text-accent-text hover:underline">
                privacy policy
              </Link>{' '}
              and{' '}
              <Link to="/terms" className="text-accent-text hover:underline">
                terms of use
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
