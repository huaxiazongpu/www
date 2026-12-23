export function fullName(person) {
  if (!person) return '';
  if (person.surname && person.given_name) return person.surname + person.given_name;
  return person.name || person.given_name || '';
}

export function givenName(person) {
  if (!person) return '';
  if (person.given_name) return person.given_name;
  if (person.surname && person.name && person.name.startsWith(person.surname) && person.name.length > person.surname.length) {
    return person.name.slice(person.surname.length);
  }
  return person.name || '';
}

export function clanName(person, inClan) {
  return inClan ? givenName(person) : fullName(person);
}

export function mapClanLineage(nodes) {
  return (nodes || []).map((n) => ({
    ...n,
    full_name: fullName(n),
    name: givenName(n),
    children: mapClanLineage(n.children),
  }));
}
