import { createRouter, createWebHistory } from 'vue-router';
import { getToken } from '../api/index.js';
import Home from '../views/Home.vue';
import Register from '../views/Register.vue';
import Login from '../views/Login.vue';
import Me from '../views/Me.vue';
import MyGenealogies from '../views/MyGenealogies.vue';
import NewGenealogy from '../views/NewGenealogy.vue';
import GenealogyDetail from '../views/GenealogyDetail.vue';
import NewPerson from '../views/NewPerson.vue';
import PersonEdit from '../views/PersonEdit.vue';
import MyPeople from '../views/MyPeople.vue';
import NewStandalonePerson from '../views/NewStandalonePerson.vue';
import GenealogyAdmins from '../views/GenealogyAdmins.vue';
import PublicHall from '../views/PublicHall.vue';
import PublicHallList from '../views/PublicHallList.vue';
import StartWorkbench from '../views/StartWorkbench.vue';
import MyHalls from '../views/MyHalls.vue';
import NewHall from '../views/NewHall.vue';
import HallEdit from '../views/HallEdit.vue';
import PublicSurname from '../views/PublicSurname.vue';
import PublicGenealogy from '../views/PublicGenealogy.vue';
import PublicLineage from '../views/PublicLineage.vue';
import PublicPerson from '../views/PublicPerson.vue';
import PublicSearch from '../views/PublicSearch.vue';
import About from '../views/About.vue';
import Links from '../views/Links.vue';
import PublicUser from '../views/PublicUser.vue';
import Messages from '../views/Messages.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // 公开只读展示站（无需登录）
    { path: '/view', redirect: '/' },
    { path: '/view/hall', component: PublicHallList, meta: { title: '祠堂' } },
    { path: '/view/hall/:id', component: PublicHall, meta: { title: '祠堂' } },
    { path: '/view/surname/:id', component: PublicSurname, meta: { title: '姓氏谱书' } },
    { path: '/view/genealogy/:id', component: PublicGenealogy, meta: { title: '谱书' } },
    { path: '/view/tree/:id', component: PublicLineage, props: { mode: 'tree' }, meta: { title: '横排世系树' } },
    { path: '/view/su/:id', component: PublicLineage, props: { mode: 'su' }, meta: { title: '苏式垂珠图' } },
    { path: '/view/person/:id', component: PublicPerson, meta: { title: '人物' } },
    { path: '/view/user/:id', component: PublicUser, meta: { title: '用户' } },
    { path: '/view/search', component: PublicSearch, meta: { title: '检索' } },
    // 修谱工作台（需登录）
    { path: '/', component: Home, meta: { title: '首页' } },
    { path: '/about', component: About, meta: { title: '关于' } },
    { path: '/links', component: Links, meta: { title: '族谱网站' } },
    { path: '/register', component: Register, meta: { title: '注册' } },
    { path: '/login', component: Login, meta: { title: '登录' } },
    { path: '/me', component: Me, meta: { title: '个人中心', requiresAuth: true } },
    { path: '/messages', component: Messages, meta: { title: '私信', requiresAuth: true } },
    { path: '/messages/:userId', component: Messages, meta: { title: '私信', requiresAuth: true } },
    { path: '/start', component: StartWorkbench, meta: { title: '开始修谱', requiresAuth: true } },
    { path: '/halls', component: MyHalls, meta: { title: '我的祠堂', requiresAuth: true } },
    { path: '/halls/new', component: NewHall, meta: { title: '新建祠堂', requiresAuth: true } },
    { path: '/halls/:id', component: HallEdit, meta: { title: '编辑祠堂', requiresAuth: true } },
    { path: '/genealogies', component: MyGenealogies, meta: { title: '我的谱书', requiresAuth: true } },
    { path: '/genealogies/new', component: NewGenealogy, meta: { title: '新建谱书', requiresAuth: true } },
    { path: '/genealogies/:id', component: GenealogyDetail, meta: { title: '谱书详情', requiresAuth: true } },
    { path: '/genealogies/:id/admins', component: GenealogyAdmins, meta: { title: '权限管理', requiresAuth: true } },
    { path: '/genealogies/:id/persons/new', component: NewPerson, meta: { title: '录入人物', requiresAuth: true } },
    { path: '/people', component: MyPeople, meta: { title: '我的人物', requiresAuth: true } },
    { path: '/people/new', component: NewStandalonePerson, meta: { title: '添加人物', requiresAuth: true } },
    { path: '/persons/:id', component: PersonEdit, meta: { title: '编辑人物', requiresAuth: true } },
  ],
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, top: 72 };
    return { top: 0 };
  },
});

router.beforeEach((to, _from, next) => {
  document.title = `${to.meta.title || ''} · 华夏总谱`;
  if (to.meta.requiresAuth && !getToken()) {
    return next({ path: '/login', query: { redirect: to.fullPath } });
  }
  next();
});

export default router;
