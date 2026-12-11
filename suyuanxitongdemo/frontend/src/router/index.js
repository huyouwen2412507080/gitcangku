import { createRouter, createWebHistory } from 'vue-router';
import JiedianJiankong from '../pages/JiedianJiankong.vue';
import LiuzhuanLuru from '../pages/LiuzhuanLuru.vue';
import SuyuanChaxun from '../pages/SuyuanChaxun.vue';
import PiciZhaohui from '../pages/PiciZhaohui.vue';

// 定义系统页面路由表
const luyouPeizhi = [
  {
    path: '/',
    redirect: '/jiankong',
  },
  {
    path: '/jiankong',
    name: 'jiedianJiankong',
    component: JiedianJiankong,
    meta: { biaoti: '联盟链节点监控' },
  },
  {
    path: '/luru',
    name: 'liuzhuanLuru',
    component: LiuzhuanLuru,
    meta: { biaoti: '跨境流转与存证' },
  },
  {
    path: '/chaxun',
    name: 'suyuanChaxun',
    component: SuyuanChaxun,
    meta: { biaoti: '扫码溯源与验真' },
  },
  {
    path: '/zhaohui',
    name: 'piciZhaohui',
    component: PiciZhaohui,
    meta: { biaoti: '跨境商品批次召回' },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes: luyouPeizhi,
});

export default router;
