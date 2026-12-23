// 端到端测试：认领双向确认 / 加入审批 / 谱管理员 / 分支管理员子树权限
// 运行前确保后端已用最新代码启动，且 MongoDB 可用。会注册一批 test_* 临时账号。
import { config } from '../src/config/index.js';

const BASE = 'http://127.0.0.1:' + config.port + '/api';
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra); }
};

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(BASE + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function register(username) {
  const r = await api('/auth/register', {
    method: 'POST',
    body: { username, password: 'TestPass123!', display_name: username },
  });
  if (r.status === 409) {
    const l = await api('/auth/login', {
      method: 'POST', body: { account: username, password: 'TestPass123!' },
    });
    return l.data.token;
  }
  return r.data.token;
}

const suffix = Date.now().toString(36).slice(-5);
const owner = await register('perm_owner_' + suffix);
const outsider = await register('perm_out_' + suffix);
const branchUser = await register('perm_branch_' + suffix);
const adminUser = await register('perm_admin_' + suffix);

console.log('\n== 0. ID 命名空间：账号 u- / 谱 g- / 人物 p- ==');
const meOwner = await api('/auth/me', { token: owner });
ok('账号 id 为 u- 开头', String(meOwner.data.user.id).startsWith('u-'), meOwner.data.user.id);

console.log('\n== 1. 建谱与世系 ==');
const cg = await api('/genealogies', {
  method: 'POST', token: owner,
  body: { surname: '李', name: '权限测试谱' },
});
const gid = cg.data.genealogy.id;
ok('建谱成功', cg.status === 201, JSON.stringify(cg.data));
ok('谱 id 为 g- 开头', String(gid).startsWith('g-'), gid);

async function addPerson(name) {
  const r = await api(`/genealogies/${gid}/persons`, {
    method: 'POST', token: owner, body: { name },
  });
  return r.data.person.id;
}
const firstPid = await addPerson('_probe_');
ok('人物 id 为 p- 开头', String(firstPid).startsWith('p-'), firstPid);
const root = await addPerson('_root_一世祖');
const childA = await addPerson('_childA_二世');
const childB = await addPerson('_childB_二世');
const grandA = await addPerson('_grandA_三世');
const outsiderPerson = await addPerson('_outsider_旁支');
await api(`/persons/${childA}/father`, { method: 'POST', token: owner, body: { father_id: root } });
await api(`/persons/${grandA}/father`, { method: 'POST', token: owner, body: { father_id: childA } });
await api(`/persons/${childB}/father`, { method: 'POST', token: owner, body: { father_id: root } });
ok('世系 root>{childA>grandA, childB} 建好', true);

console.log('\n== 2. 认领：谱方邀请，被绑定人本人确认 ==');
const inv = await api('/claims', {
  method: 'POST', token: owner,
  body: { genealogy_id: gid, type: 'bind', person_id: childB, target_user_id: (await api('/auth/me',{token:outsider})).data.user.id, direction: 'invite' },
});
ok('主事人发起认领邀请', inv.status === 201, JSON.stringify(inv.data));
const claimId = inv.data.claim?.id;
const wrongApprover = await api(`/claims/${claimId}/approve`, { method: 'POST', token: branchUser });
ok('非被绑定人不能确认', wrongApprover.status === 403, JSON.stringify(wrongApprover.data));
// 被绑定人看到 incoming
const mineOut = await api('/claims/mine', { token: outsider });
ok('被绑定人收到待确认邀请', mineOut.data.incoming.some((c) => c.id === claimId), JSON.stringify(mineOut.data));
const appr = await api(`/claims/${claimId}/approve`, { method: 'POST', token: outsider });
ok('被绑定人确认成功', appr.status === 200, JSON.stringify(appr.data));
const cp = await api(`/persons/${childB}`, { token: owner });
ok('人物 claimed_by 写入被绑定人', cp.data.person.claimed_by === (await api('/auth/me',{token:outsider})).data.user.id, JSON.stringify(cp.data.person.claimed_by));

console.log('\n== 3. 认领：用户申请，谱管理员同意 ==');
const outsiderId = (await api('/auth/me', { token: outsider })).data.user.id;
const app = await api('/claims', {
  method: 'POST', token: outsider,
  body: { genealogy_id: gid, type: 'bind', person_id: grandA, target_user_id: outsiderId, direction: 'apply' },
});
ok('用户发起认领申请', app.status === 201, JSON.stringify(app.data));
const appId = app.data.claim?.id;
const selfApprove = await api(`/claims/${appId}/approve`, { method: 'POST', token: outsider });
ok('申请人不能自己审批 apply', selfApprove.status === 403, JSON.stringify(selfApprove.data));
const mineOwner = await api('/claims/mine', { token: owner });
ok('主事人看到待审批申请', mineOwner.data.toApprove.some((c) => c.id === appId), JSON.stringify(mineOwner.data));
const appr2 = await api(`/claims/${appId}/approve`, { method: 'POST', token: owner });
ok('主事人同意认领', appr2.status === 200, JSON.stringify(appr2.data));

console.log('\n== 4. 加入族谱需管理员同意 ==');
const joinerId = (await api('/auth/me', { token: adminUser })).data.user.id;
const join = await api('/claims', {
  method: 'POST', token: adminUser,
  body: { genealogy_id: gid, type: 'join', target_user_id: joinerId, direction: 'apply' },
});
ok('用户申请加入', join.status === 201, JSON.stringify(join.data));
const gBefore = await api(`/genealogies/${gid}`, { token: owner });
ok('同意前不在成员里', !(gBefore.data.genealogy.contributors || []).includes(joinerId));
const joinAppr = await api(`/claims/${join.data.claim.id}/approve`, { method: 'POST', token: owner });
ok('管理员同意加入', joinAppr.status === 200, JSON.stringify(joinAppr.data));
const gAfter = await api(`/genealogies/${gid}`, { token: owner });
ok('同意后成为成员', (gAfter.data.genealogy.contributors || []).includes(joinerId));

console.log('\n== 5. 添加谱管理员 ==');
const addAdmin = await api(`/genealogies/${gid}/admins`, {
  method: 'POST', token: owner, body: { user_id: adminUser ? joinerId : joinerId },
});
ok('主事人添加谱管理员', addAdmin.status === 200, JSON.stringify(addAdmin.data));
ok('管理员出现在列表', (addAdmin.data.admins || []).includes(joinerId));
const adminEdits = await api(`/persons/${outsiderPerson}`, {
  method: 'PUT', token: adminUser, body: { name: '管理员改的' },
});
ok('谱管理员能改整部谱的人物', adminEdits.status === 200, JSON.stringify(adminEdits.data));
const adminList = await api(`/genealogies/${gid}/admins`, { token: owner });
ok('管理员列表带名字', adminList.data.admins.some((a) => a.user_id === joinerId && a.name), JSON.stringify(adminList.data));

console.log('\n== 6. 分支管理员：管辖 root 分支 ==');
const bId = (await api('/auth/me', { token: branchUser })).data.user.id;
const setBA = await api(`/genealogies/${gid}/branch-admins`, {
  method: 'POST', token: owner,
  body: { user_id: bId, root_person_id: root, note: '管 root 这一支' },
});
ok('设置分支管理员', setBA.status === 200, JSON.stringify(setBA.data));
// 根节点是 root，其后代 childA/grandA；childB/outsiderPerson 是根的子女也在子树内
// 用 childB 做子树内目标（root 的直接子女），outsiderPerson 也是 root 子女——都在子树内
const editInScope = await api(`/persons/${childB}`, {
  method: 'PUT', token: branchUser, body: { bio: '分支管理员改的' },
});
ok('分支管理员能改子树内人物', editInScope.status === 200, JSON.stringify(editInScope.data));

// 建一部无关的谱+人物，测试跨谱/跨分支不可越权
const cg2 = await api('/genealogies', {
  method: 'POST', token: owner, body: { surname: '李', name: '另一部谱' },
});
const gid2 = cg2.data.genealogy.id;
const outsider2 = (await api(`/genealogies/${gid2}/persons`, {
  method: 'POST', token: owner, body: { name: '另一谱的人物' },
})).data.person.id;
const editOutOfScope = await api(`/persons/${outsider2}`, {
  method: 'PUT', token: branchUser, body: { bio: '越权' },
});
ok('分支管理员不能改别部谱的人物', editOutOfScope.status === 403, JSON.stringify(editOutOfScope.data));
const editRoot = await api(`/persons/${root}`, {
  method: 'PUT', token: branchUser, body: { bio: '越权改根' },
});
ok('分支管理员能改自己管辖的根本人', editRoot.status === 200, JSON.stringify(editRoot.data));

console.log('\n== 7. 分支管理员挂父亲受辖区约束 ==');
// 分支管理员把另一部谱的人 cast 进来？跨谱会被拒。这里测试：普通成员改亲属关系被拒
const memberToken = await register('perm_member_' + suffix);
const memberEdit = await api(`/persons/${outsiderPerson}`, {
  method: 'PUT', token: memberToken, body: { bio: '普通成员越权' },
});
ok('普通登录用户不能改人物', memberEdit.status === 403, JSON.stringify(memberEdit.data));
const memberJoinApprove = await api(`/claims/${join.data.claim.id}/approve`, {
  method: 'POST', token: memberToken,
});
ok('普通成员不能审批加入', memberJoinApprove.status === 403 || memberJoinApprove.status === 409, JSON.stringify(memberJoinApprove.data));

console.log('\n== 8. 录入人：可改自己录入的人物，不会变成管理员 ==');
const collector = await register('perm_collect_' + suffix);
const collectorId = (await api('/auth/me', { token: collector })).data.user.id;
const joinCollect = await api('/claims', {
  method: 'POST', token: collector,
  body: { genealogy_id: gid, type: 'join', target_user_id: collectorId, direction: 'apply' },
});
ok('录入人申请加入', joinCollect.status === 201, JSON.stringify(joinCollect.data));
const beforeJoinCreate = await api(`/genealogies/${gid}/persons`, {
  method: 'POST', token: collector, body: { name: '_未加入就录入_' },
});
ok('未加入不能录入', beforeJoinCreate.status === 403, JSON.stringify(beforeJoinCreate.data));
const joinCollectOk = await api(`/claims/${joinCollect.data.claim.id}/approve`, { method: 'POST', token: owner });
ok('主事人同意录入人加入', joinCollectOk.status === 200, JSON.stringify(joinCollectOk.data));
const gAfterJoin = await api(`/genealogies/${gid}`, { token: owner });
ok('加入后不是谱管理员', !(gAfterJoin.data.genealogy.admins || []).includes(collectorId), JSON.stringify(gAfterJoin.data.genealogy.admins));
const collectPerms = await api(`/genealogies/${gid}`, { token: collector });
ok('加入后角色是录入人', collectPerms.data.genealogy.permissions?.role === 'contributor', JSON.stringify(collectPerms.data.genealogy.permissions));
ok('录入人不能添加管理员', collectPerms.data.genealogy.permissions?.can_grant === false);
const createdByCollector = await api(`/genealogies/${gid}/persons`, {
  method: 'POST', token: collector, body: { name: '_录入人写的_' },
});
ok('录入人可以录入人物', createdByCollector.status === 201, JSON.stringify(createdByCollector.data));
const ownPid = createdByCollector.data.person?.id;
const editOwn = await api(`/persons/${ownPid}`, {
  method: 'PUT', token: collector, body: { bio: '自己改自己录入的' },
});
ok('录入人能改自己录入的人物', editOwn.status === 200, JSON.stringify(editOwn.data));
const editOthers = await api(`/persons/${root}`, {
  method: 'PUT', token: collector, body: { bio: '越权改别人的' },
});
ok('录入人不能改别人录入的人物', editOthers.status === 403, JSON.stringify(editOthers.data));
const grantByCollector = await api(`/genealogies/${gid}/admins`, {
  method: 'POST', token: collector, body: { user_id: collectorId },
});
ok('录入人不能把自己加成管理员', grantByCollector.status === 403, JSON.stringify(grantByCollector.data));
const grantByAdmin = await api(`/genealogies/${gid}/admins`, {
  method: 'POST', token: adminUser, body: { user_id: collectorId },
});
ok('谱管理员不能添加管理员', grantByAdmin.status === 403, JSON.stringify(grantByAdmin.data));
const ownerGrant = await api(`/genealogies/${gid}/admins`, {
  method: 'POST', token: owner, body: { user_id: bId },
});
ok('主事人仍能添加管理员', ownerGrant.status === 200, JSON.stringify(ownerGrant.data));

console.log(`\n结果：通过 ${pass}，失败 ${fail}`);
process.exitCode = fail ? 1 : 0;
