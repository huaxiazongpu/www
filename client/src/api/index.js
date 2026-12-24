const BASE = '/api';
const TOKEN_KEY = 'huaxia_token';

let token = localStorage.getItem(TOKEN_KEY) || null;

export function getToken() {
  return token;
}

export function setToken(value) {
  token = value;
  if (value) localStorage.setItem(TOKEN_KEY, value);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('连不上服务器，请确认后端已启动');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || '请求失败');
    err.code = data.code;
    err.details = data.details;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  me: () => request('/auth/me', { auth: true }),
};

export const healthApi = {
  check: () => request('/health'),
};

export async function uploadFile(file, surname) {
  const fd = new FormData();
  fd.append('file', file);
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const qs = surname ? ('?surname=' + encodeURIComponent(surname)) : '';
  let res;
  try {
    res = await fetch(BASE + '/uploads' + qs, { method: 'POST', headers, body: fd });
  } catch {
    throw new Error('连不上服务器，请确认后端已启动');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || '上传失败');
    err.code = data.code;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const uploadApi = {
  file: (file, surname) => uploadFile(file, surname),
};

export const hallApi = {
  list: () => request('/halls', { auth: true }),
  create: (payload) => request('/halls', { method: 'POST', body: payload, auth: true }),
  get: (id) => request(`/halls/${id}`, { auth: true }),
  update: (id, payload) => request(`/halls/${id}`, { method: 'PUT', body: payload, auth: true }),
  publish: (id) => request(`/halls/${id}/publish`, { method: 'POST', auth: true }),
};

export const genealogyApi = {
  list: () => request('/genealogies', { auth: true }),
  create: (payload) => request('/genealogies', { method: 'POST', body: payload, auth: true }),
  get: (id) => request(`/genealogies/${id}`, { auth: true }),
  update: (id, payload) => request(`/genealogies/${id}`, { method: 'PUT', body: payload, auth: true }),
  publish: (id) => request(`/genealogies/${id}/publish`, { method: 'POST', auth: true }),
  persons: (id) => request(`/genealogies/${id}/persons`, { auth: true }),
  searchPersons: (id, q) =>
    request(`/genealogies/${encodeURIComponent(id)}/persons/search?q=${encodeURIComponent(q)}`, { auth: true }),
  createPerson: (id, payload) => request(`/genealogies/${id}/persons`, { method: 'POST', body: payload, auth: true }),
  relations: (id) => request(`/genealogies/${id}/relations`, { auth: true }),
  lineage: (id) => request(`/genealogies/${id}/lineage`, { auth: true }),
  admins: (id) => request(`/genealogies/${id}/admins`, { auth: true }),
  addAdmin: (id, userId) => request(`/genealogies/${id}/admins`, { method: 'POST', body: { user_id: userId }, auth: true }),
  removeAdmin: (id, userId) => request(`/genealogies/${id}/admins/${userId}`, { method: 'DELETE', auth: true }),
  addBranchAdmin: (id, userId, rootPersonId, note) =>
    request(`/genealogies/${id}/branch-admins`, { method: 'POST', body: { user_id: userId, root_person_id: rootPersonId, note }, auth: true }),
  removeBranchAdmin: (id, userId) => request(`/genealogies/${id}/branch-admins/${userId}`, { method: 'DELETE', auth: true }),
};

export const userApi = {
  search: (q) => request(`/users/search?q=${encodeURIComponent(q)}`, { auth: true }),
  merit: () => request('/users/merit', { auth: true }),
  following: () => request('/users/following', { auth: true }),
  followers: () => request('/users/followers', { auth: true }),
  follow: (id) => request(`/users/${encodeURIComponent(id)}/follow`, { method: 'POST', auth: true }),
  unfollow: (id) => request(`/users/${encodeURIComponent(id)}/follow`, { method: 'DELETE', auth: true }),
};

export const messageApi = {
  threads: () => request('/messages', { auth: true }),
  unread: () => request('/messages/unread', { auth: true }),
  thread: (userId) => request(`/messages/${encodeURIComponent(userId)}`, { auth: true }),
  send: (toId, text) => request('/messages', { method: 'POST', body: { to_id: toId, text }, auth: true }),
};

export const claimApi = {
  create: (payload) => request('/claims', { method: 'POST', body: payload, auth: true }),
  mine: () => request('/claims/mine', { auth: true }),
  forGenealogy: (gid) => request(`/claims/genealogy/${gid}`, { auth: true }),
  approve: (id, note) => request(`/claims/${id}/approve`, { method: 'POST', body: { note }, auth: true }),
  reject: (id, note) => request(`/claims/${id}/reject`, { method: 'POST', body: { note }, auth: true }),
  cancel: (id) => request(`/claims/${id}`, { method: 'DELETE', auth: true }),
};

// 公开只读接口（无需登录，只返回 published+public）
export const publicApi = {
  surnames: () => request('/public/surnames'),
  genealogies: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.surname) qs.set('surname', params.surname);
    if (params.q) qs.set('q', params.q);
    const s = qs.toString();
    return request('/public/genealogies' + (s ? '?' + s : ''));
  },
  genealogy: (id) => request(`/public/genealogies/${encodeURIComponent(id)}`),
  lineage: (id, opts = {}) => {
    const qs = new URLSearchParams();
    if (opts.root) qs.set('root', opts.root);
    if (opts.depth) qs.set('depth', String(opts.depth));
    const s = qs.toString();
    return request(`/public/genealogies/${encodeURIComponent(id)}/lineage` + (s ? '?' + s : ''));
  },
  person: (id) => request(`/public/persons/${encodeURIComponent(id)}`),
  personLineage: (id, opts = {}) => {
    const qs = new URLSearchParams();
    if (opts.view) qs.set('view', opts.view);
    if (opts.depth) qs.set('depth', String(opts.depth));
    const s = qs.toString();
    return request(`/public/persons/${encodeURIComponent(id)}/lineage` + (s ? '?' + s : ''));
  },
  people: () => request('/public/persons'),
  search: (q) => request('/public/search?q=' + encodeURIComponent(q)),
  halls: () => request('/public/halls'),
  hall: (id) => request(`/public/halls/${encodeURIComponent(id)}`),
  user: (id) => request(`/public/users/${encodeURIComponent(id)}`, { auth: true }),
};

export const personApi = {
  list: () => request('/persons', { auth: true }),
  create: (payload) => request('/persons', { method: 'POST', body: payload, auth: true }),
  get: (id) => request(`/persons/${id}`, { auth: true }),
  update: (id, payload) => request(`/persons/${id}`, { method: 'PUT', body: payload, auth: true }),
  remove: (id) => request(`/persons/${id}`, { method: 'DELETE', auth: true }),
  publish: (id) => request(`/persons/${id}/publish`, { method: 'POST', auth: true }),
  attach: (id, genealogyId) =>
    request(`/persons/${id}/genealogy`, { method: 'POST', body: { genealogy_id: genealogyId }, auth: true }),
  setFather: (id, fatherId) =>
    request(`/persons/${id}/father`, { method: 'POST', body: { father_id: fatherId }, auth: true }),
  clearFather: (id) => request(`/persons/${id}/father`, { method: 'DELETE', auth: true }),
  // 「设置子女」= 在子女身上设置父亲为当前人物，复用同一接口
  setChild: (parentId, childId) =>
    request(`/persons/${childId}/father`, { method: 'POST', body: { father_id: parentId }, auth: true }),
  removeChild: (childId) => request(`/persons/${childId}/father`, { method: 'DELETE', auth: true }),
  addChild: (parentId, payload) =>
    request(`/persons/${parentId}/children`, { method: 'POST', body: payload, auth: true }),
  claim: (id) => request(`/persons/${id}/claim`, { method: 'POST', auth: true }),
  comments: (id) => request(`/persons/${id}/comments`, { auth: true }),
  addComment: (id, payload) => request(`/persons/${id}/comments`, { method: 'POST', body: payload, auth: true }),
  removeComment: (id, cid) => request(`/persons/${id}/comments/${cid}`, { method: 'DELETE', auth: true }),
};
