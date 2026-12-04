import type { QA } from '../components/Accordion';

export const PATIENT_FAQ: QA[] = [
  {
    q: 'Is DocNear free for patients?',
    a: 'Yes. Creating an account and booking are free. You pay the consultation fee shown on the doctor’s profile directly at the clinic.',
  },
  {
    q: 'How do I know a time slot is really available?',
    a: 'Slots come straight from the doctor’s published working hours and live bookings. A slot can only be held by one request at a time, so you will never be double-booked.',
  },
  {
    q: 'What is the 6-digit visit code?',
    a: 'Once the doctor confirms your request, a private code appears in your appointments. Share it with the doctor at your visit. It confirms the appointment took place and unlocks your review. Only you can see it.',
  },
  {
    q: 'Can I cancel an appointment?',
    a: 'Yes. Open the appointment and choose Cancel. The slot is released immediately and the doctor sees your optional reason.',
  },
  {
    q: 'Is DocNear for emergencies?',
    a: 'No. DocNear is for planned visits. In an emergency, call your local emergency number or go to the nearest emergency department.',
  },
];

export const DOCTOR_FAQ: QA[] = [
  {
    q: 'How do I start receiving bookings?',
    a: 'Register as a doctor. Your profile goes live with default hours (Mon–Fri, 9:00–17:00). Adjust your working hours, add a bio and pin your clinic location to appear in “Near me” results.',
  },
  {
    q: 'Do I have to accept every request?',
    a: 'No. Every request waits for you. Accept or decline from your overview or the appointments table. Patients are notified instantly either way.',
  },
  {
    q: 'How do I mark a visit as completed?',
    a: 'On the day of the visit, open the appointment and choose Complete visit. Enter the 6-digit code the patient shows you, and optionally add notes for the patient.',
  },
  {
    q: 'Can I pause bookings?',
    a: 'Yes. Switch off “Accepting bookings” on your overview. Existing appointments stay as they are; new requests are paused until you switch it back on.',
  },
];

export const ACCOUNT_FAQ: QA[] = [
  {
    q: 'I forgot my password',
    a: 'Use “Forgot password?” on the sign-in page. We’ll e-mail you a link to choose a new one.',
  },
  {
    q: 'How do I change my details?',
    a: 'Open Settings from the sidebar. Patients can update personal details; doctors can update their profile, practice, location and timezone.',
  },
  {
    q: 'How do I delete my account?',
    a: 'Open Settings → Delete account. Cancel any upcoming appointments first. Deletion is permanent and removes your profile, appointments and reviews.',
  },
];
