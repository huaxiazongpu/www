import { surnameFolder } from './surnameFolder.js';

function trim(value) {
  return String(value || '').trim();
}

export function splitPersonName(fullName, preferredSurname = '') {
  const raw = trim(fullName);
  const preferred = trim(preferredSurname);
  if (!raw) return { surname: preferred, given_name: '', name: preferred };

  if (preferred && raw.startsWith(preferred) && raw.length > preferred.length) {
    const given = raw.slice(preferred.length);
    return { surname: preferred, given_name: given, name: preferred + given };
  }
  if (preferred) {
    return { surname: preferred, given_name: raw, name: preferred + raw };
  }

  const guessed = surnameFolder(raw);
  if (guessed && raw.startsWith(guessed) && raw.length > guessed.length) {
    return { surname: guessed, given_name: raw.slice(guessed.length), name: raw };
  }
  if (preferred) {
    return { surname: preferred, given_name: raw, name: preferred + raw };
  }
  return { surname: guessed, given_name: raw.slice((guessed || '').length) || raw, name: raw };
}

export function composePersonName(input = {}, fallbackSurname = '') {
  const surname = trim(input.surname);
  const given = trim(input.given_name);
  const full = trim(input.name);
  const fallback = trim(fallbackSurname);

  if (surname && given) {
    return { surname, given_name: given, name: surname + given };
  }
  if (given && (surname || fallback)) {
    const s = surname || fallback;
    return { surname: s, given_name: given, name: s + given };
  }
  if (full) return splitPersonName(full, surname || fallback);
  if (surname && full) return splitPersonName(full, surname);
  return null;
}

export function applyPersonName(target, input, fallbackSurname = '') {
  const next = composePersonName(
    {
      surname: input.surname !== undefined ? input.surname : target.surname,
      given_name: input.given_name !== undefined ? input.given_name : target.given_name,
      name: input.name !== undefined ? input.name : target.name,
    },
    fallbackSurname || target.surname || ''
  );
  if (!next || !next.given_name || !next.surname) return null;
  target.surname = next.surname;
  target.given_name = next.given_name;
  target.name = next.name;
  return next;
}
