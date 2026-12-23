// 权限集中判断。角色分层与 README「修谱的角色与权限」对齐：
// - 系统管理员 / 主事人(owner) / 谱管理员(admins)：管整部谱
// - 分支管理员(branch_admins)：绑定某个人物为根，管其本人及所有后代
// - 录入人(contributors / person.owner_id)：可录入人物，并修改自己录入的那一条
// - 认领人(claimed_by)：可维护自己认领的那一条人物
// 录入人物不会自动成为谱管理员；管理员只能由主事人添加。

// 统一用账号的业务 ID（u-）；兜底 _id 兼容尚未迁移的对象
const uid = (user) => (user ? String(user.id || user._id) : '');

export function isOwner(user, genealogy) {
  if (!user || !genealogy) return false;
  return String(genealogy.owner_id || '') === uid(user);
}

export function isGenealogyAdmin(user, genealogy) {
  if (!user || !genealogy) return false;
  const me = uid(user);
  return (genealogy.admins || []).some((id) => String(id) === me);
}

export function isContributor(user, genealogy) {
  if (!user || !genealogy) return false;
  const me = uid(user);
  return (genealogy.contributors || []).some((id) => String(id) === me);
}

// 全谱管理权：系统管理员、主事人、谱管理员
export function canManage(user, genealogy) {
  if (!user || !genealogy) return false;
  if (user.role === 'admin' || user.role === 'chief_editor') return true;
  return isOwner(user, genealogy) || isGenealogyAdmin(user, genealogy);
}

// 主事人或系统级角色：仅他们能增删谱管理员 / 分支管理员，防止权限层层扩散
export function canGrant(user, genealogy) {
  if (!user || !genealogy) return false;
  if (user.role === 'admin' || user.role === 'chief_editor') return true;
  return String(genealogy.owner_id || '') === uid(user);
}

// 该用户在本谱管辖的分支根节点列表
export function branchRootsOf(user, genealogy) {
  if (!user || !genealogy) return [];
  const me = uid(user);
  return (genealogy.branch_admins || [])
    .filter((ba) => String(ba.user_id) === me)
    .map((ba) => ba.root_person_id);
}

export function isBranchAdmin(user, genealogy) {
  return branchRootsOf(user, genealogy).length > 0;
}

// 由 relations 构造 子->父 映射（father 方向：from=子, to=父）
export function buildFatherMap(relations = []) {
  const map = {};
  relations.forEach((r) => {
    if (r.type === 'father') map[r.from] = r.to;
  });
  return map;
}

// personId 是否等于 root，或沿父系追溯能到达 root（即 root 的后代）
export function isInSubtree(personId, rootId, fatherMap = {}) {
  if (!personId || !rootId) return false;
  if (personId === rootId) return true;
  let cur = personId;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    cur = fatherMap[cur];
    if (cur === rootId) return true;
  }
  return false;
}

export function isPersonCreator(user, person) {
  if (!user || !person) return false;
  return String(person.owner_id || '') === uid(user);
}

// 本谱成员、主事人、谱管理员、分支管理员都可以录入人物
export function canEnterPerson(user, genealogy) {
  if (canManage(user, genealogy)) return true;
  if (isBranchAdmin(user, genealogy)) return true;
  return isContributor(user, genealogy);
}

// 对某个人物是否有编辑权：全谱管理、自己录入、自己认领、或落在管辖分支内
export function canEditPerson(user, genealogy, person, fatherMap = {}) {
  if (canManage(user, genealogy)) return true;
  if (!user || !genealogy || !person) return false;
  const me = uid(user);
  if (isPersonCreator(user, person)) return true;
  if (String(person.claimed_by || '') === me) return true;
  const roots = branchRootsOf(user, genealogy);
  return roots.some((root) => isInSubtree(person.id, root, fatherMap));
}

export function canDeletePerson(user, genealogy, person, fatherMap = {}) {
  if (canManage(user, genealogy)) return true;
  if (!user || !genealogy || !person) return false;
  if (isPersonCreator(user, person)) return true;
  const roots = branchRootsOf(user, genealogy);
  return roots.some((root) => isInSubtree(person.id, root, fatherMap));
}

export function genealogyAccess(user, genealogy) {
  const owner = isOwner(user, genealogy);
  const admin = isGenealogyAdmin(user, genealogy);
  const branch = isBranchAdmin(user, genealogy);
  const contributor = isContributor(user, genealogy);
  const manage = canManage(user, genealogy);
  let role = 'viewer';
  if (owner) role = 'owner';
  else if (admin || (user && (user.role === 'admin' || user.role === 'chief_editor'))) role = 'admin';
  else if (branch) role = 'branch_admin';
  else if (contributor) role = 'contributor';
  return {
    role,
    can_manage: manage,
    can_grant: canGrant(user, genealogy),
    can_enter: canEnterPerson(user, genealogy),
    can_publish: manage,
    can_edit_info: manage,
  };
}

// 分支管理员可在哪个范围内挂父子关系：被挂的人与新父亲都须落在同一管辖子树
export function canReachPerson(user, genealogy, personId, fatherMap = {}) {
  if (canManage(user, genealogy)) return true;
  const roots = branchRootsOf(user, genealogy);
  return roots.some((root) => isInSubtree(personId, root, fatherMap));
}

export function canView(user, genealogy) {
  if (canManage(user, genealogy)) return true;
  if (!user || !genealogy) return false;
  if (isContributor(user, genealogy)) return true;
  if (isBranchAdmin(user, genealogy)) return true;
  return genealogy.status === 'published' && genealogy.visibility === 'public';
}
