export type Errors<T> = Partial<Record<keyof T, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9\s\-().]{7,20}$/;

export function validateEmail(email: string): string | undefined {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address';
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Use at least 8 characters';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return 'Include at least one letter and one number';
  return undefined;
}

export function validateName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return 'Full name is required';
  if (trimmed.length < 2) return 'Name is too short';
  if (trimmed.length > 120) return 'Name is too long';
  return undefined;
}

export function validatePhone(phone: string, required = false): string | undefined {
  if (!phone.trim()) return required ? 'Phone number is required' : undefined;
  if (!PHONE_RE.test(phone.trim())) return 'Enter a valid phone number';
  return undefined;
}

export function validateIntegerRange(value: string, min: number, max: number, label: string): string | undefined {
  if (value.trim() === '') return `${label} is required`;
  if (!/^\d+$/.test(value.trim())) return `${label} must be a whole number`;
  const n = Number(value);
  if (n < min || n > max) return `${label} must be between ${min} and ${max}`;
  return undefined;
}

export function validateMoney(value: string, max = 100000): string | undefined {
  if (value.trim() === '') return 'Consultation fee is required';
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value.trim())) return 'Enter a valid amount';
  if (Number(value) > max) return `Fee must be at most ${max}`;
  return undefined;
}

export function hasErrors<T>(errors: Errors<T>): boolean {
  return Object.values(errors).some(Boolean);
}
