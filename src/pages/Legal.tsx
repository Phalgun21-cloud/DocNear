import type { ReactNode } from 'react';
import { usePageTitle } from '../hooks/usePageTitle';
import { env } from '../lib/env';

const UPDATED = 'November 2026';

function LegalPage({ title, intro, sections }: { title: string; intro: ReactNode; sections: { h: string; body: ReactNode }[] }) {
  usePageTitle(title);
  const contact = env.supportEmail ? (
    <a href={`mailto:${env.supportEmail}`} className="text-accent-text hover:underline">
      {env.supportEmail}
    </a>
  ) : (
    'the operator of this service'
  );
  return (
    <article className="mx-auto max-w-3xl">
      <header className="mb-8 border-b border-line pb-6">
        <p className="text-xs text-muted">Last updated {UPDATED}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{intro}</p>
      </header>
      <div className="space-y-7">
        {sections.map((s, i) => (
          <section key={s.h}>
            <h2 className="text-[15px] font-semibold text-fg">
              {i + 1}. {s.h}
            </h2>
            <div className="mt-2 space-y-2 text-[14px] leading-relaxed text-fg-2">{s.body}</div>
          </section>
        ))}
        <section>
          <h2 className="text-[15px] font-semibold text-fg">Contact</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-fg-2">Questions about this document can be sent to {contact}.</p>
        </section>
      </div>
      <p className="mt-10 rounded-md border border-line bg-subtle px-4 py-3 text-xs text-muted">
        This document is a starting template for operators of DocNear. Have it reviewed by a qualified legal professional for your jurisdiction (for example HIPAA, GDPR or India’s DPDP Act) before serving real patients.
      </p>
    </article>
  );
}

export function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This policy explains what information DocNear collects, how it is used, and the choices you have."
      sections={[
        {
          h: 'Information we collect',
          body: (
            <>
              <p>
                <strong>Account details:</strong> name, e-mail address, phone number and password (stored as a secure hash by our authentication provider).
              </p>
              <p>
                <strong>Patient details you choose to add:</strong> date of birth, gender, blood group and address.
              </p>
              <p>
                <strong>Doctor details:</strong> specialty, qualifications, experience, consultation fee, clinic address, location coordinates, timezone and working hours.
              </p>
              <p>
                <strong>Appointments:</strong> date, time, status, the reason for visit you enter, visit notes written by the doctor, and reviews.
              </p>
            </>
          ),
        },
        {
          h: 'How we use information',
          body: (
            <p>
              To create and secure your account, show doctors in the directory, process appointment requests, notify you about changes, verify completed visits, and display reviews. We do not sell personal information.
            </p>
          ),
        },
        {
          h: 'Who can see your information',
          body: (
            <>
              <p>Doctor profiles (name, specialty, qualifications, fee, clinic location, hours and reviews) are public. Doctors’ e-mail addresses are never shown publicly.</p>
              <p>A doctor can see a patient’s name, contact details, age, gender, blood group and reason for visit only for appointments that patient booked with them. Visit codes are visible only to the patient.</p>
              <p>Reviews show the reviewer’s first name only.</p>
            </>
          ),
        },
        {
          h: 'Location',
          body: <p>If you use “Near me”, your browser shares your approximate location with the page to sort doctors by distance. It is used in your browser only and is not stored.</p>,
        },
        {
          h: 'AI health assistant',
          body: <p>Messages you send to the assistant are forwarded to a third-party AI provider to generate a reply. Do not include information that identifies you. The assistant provides general information only.</p>,
        },
        {
          h: 'Retention and deletion',
          body: <p>Your information is kept while your account is active. You can delete your account at any time from Settings; this permanently removes your profile, appointments and reviews.</p>,
        },
        {
          h: 'Security',
          body: <p>Data is encrypted in transit. Access is restricted per user at the database level, and appointment rules are enforced on the server.</p>,
        },
      ]}
    />
  );
}

export function Terms() {
  return (
    <LegalPage
      title="Terms of use"
      intro="By creating an account or using DocNear you agree to these terms."
      sections={[
        {
          h: 'What DocNear is',
          body: <p>DocNear is an appointment booking tool that connects patients with independent doctors. DocNear does not provide medical advice, diagnosis or treatment, and is not a healthcare provider.</p>,
        },
        {
          h: 'Not for emergencies',
          body: <p>Do not use DocNear for medical emergencies. Call your local emergency number or go to the nearest emergency department.</p>,
        },
        {
          h: 'Accounts',
          body: <p>You must provide accurate information and keep your password secure. You are responsible for activity under your account. Doctors must hold the qualifications and registrations they claim.</p>,
        },
        {
          h: 'Bookings',
          body: (
            <>
              <p>An appointment request is not confirmed until the doctor accepts it. Doctors may decline or cancel appointments; patients may cancel upcoming appointments.</p>
              <p>Consultation fees are set by doctors and paid directly to them. DocNear does not process payments.</p>
            </>
          ),
        },
        {
          h: 'Reviews',
          body: <p>Reviews must reflect a genuine, completed visit and must not contain abusive, false or personal information about others.</p>,
        },
        {
          h: 'AI assistant',
          body: <p>The assistant provides general information that may be incomplete or incorrect. Always consult a qualified professional about your health.</p>,
        },
        {
          h: 'Limitation of liability',
          body: <p>DocNear is provided “as is”. To the extent permitted by law, the operator is not liable for the medical care provided by doctors or for losses arising from use of the service.</p>,
        },
        {
          h: 'Changes',
          body: <p>These terms may be updated. Continued use after an update means you accept the revised terms.</p>,
        },
      ]}
    />
  );
}
