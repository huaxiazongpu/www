// 权限集中判断。角色分层与 README「修谱的角色与权限」对齐：
// - 系统管理员 / 主事人(owner) / 谱管理员(admins)：管整部谱
// - 分支管理员(branch_admins)：绑定某个人物为根，管其本人及所有后代
// - 认领人(claimed_by)：可维护自己认领的那一条人物

// 统一用账号的业务 ID（u-）；兜底 _id 兼容尚未迁移的对象
const uid = (user) => (user ? String(user.id || user._id) : '');

// 全谱管理权：系统管理员、主事人、谱管理员
export function canManage(user, genealogy) {
  if (!user || !genealogy) return false;
  if (user.role === 'admin' || user.role === 'chief_editor') return true;
  const me = uid(user);
  if (String(genealogy.owner_id || '') === me) return true;
  return (genealogy.admins || []).some((id) => String(id) === me);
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

// 对某个人物是否有编辑/删除权
export function canEditPerson(user, genealogy, person, fatherMap = {}) {
  if (canManage(user, genealogy)) return true;
  if (!user || !genealogy || !person) return false;
  const me = uid(user);
  if (String(person.claimed_by || '') === me) return true;
  const roots = branchRootsOf(user, genealogy);
  return roots.some((root) => isInSubtree(person.id, root, fatherMap));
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
  const me = uid(user);
  if ((genealogy.contributors || []).some((id) => String(id) === me)) return true;
  if (isBranchAdmin(user, genealogy)) return true;
  return genealogy.status === 'published' && genealogy.visibility === 'public';
}
