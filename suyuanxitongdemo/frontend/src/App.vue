<script setup>
import { computed, onMounted, onUnmounted, ref, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import {
  Fold, Expand, Bell, ArrowDown, Refresh, Search as SearchIcon,
  Connection, DataLine, CircleCheck, CircleClose, WarningFilled,
  Monitor, EditPen, Search, Operation, Link, Timer,
  FullScreen, Aim, Clock, Collection, Delete, QuestionFilled, TrendCharts,
  Sunny, Document, Compass, Close,
} from '@element-plus/icons-vue';

import Cebianlan from './components/Cebianlan.vue';
import QuKuaiLiuLanQi from './components/chaxun/QuKuaiLiuLanQi.vue';
import KeXinDuPingFen from './components/chaxun/KeXinDuPingFen.vue';
import LiuZhuanLuJing from './components/luru/LiuZhuanLuJing.vue';
import { huoquJiedianZhuangtai, chufaJiedianTongbu, huoquQukuaiLiebiao } from './api/jiedianApi.js';
import { chaxunSuyuanShijianzhou } from './api/suyuanApi.js';
import { shiFouYanshiMoShi } from './api/syQingqiu.js';
import {
  jianceFengxian,
  fengxianKoufen,
  fengxianTongji,
  zhuruYichang,
} from './components/gongju/syFengxianJiancha.js';
import { jueseXuanxiangLiebiao } from './peizhi/jueseZidian.js';
import { syDuanHaxi } from './components/gongju/syGeshihua.js';
import {
  syQuanwangShuaxinXinhao,
  syQuanwangShuaxinZhong,
  syChufaQuanwangShuaxin,
} from './components/gongju/syShuaxinTongzhi.js';

const route = useRoute();
const router = useRouter();

/* ===================== 布局状态 ===================== */
const ceBianZhanKai = ref(true);
function qiehuanCeBian() {
  ceBianZhanKai.value = !ceBianZhanKai.value;
}

/* ===================== 角色视角 ===================== */
const DANGQIAN_JUESE_KEY = 'sy-dangqian-juese';
const dangqianJuese = ref(localStorage.getItem(DANGQIAN_JUESE_KEY) || 'gongyingshang');
const juesePeizhi = computed(
  () => jueseXuanxiangLiebiao.find((xiang) => xiang.juese === dangqianJuese.value) || jueseXuanxiangLiebiao[0],
);
function qiehuanJuese(juese) {
  dangqianJuese.value = juese;
  localStorage.setItem(DANGQIAN_JUESE_KEY, juese);
  ElMessage.success(`已切换至「${jueseXuanxiangLiebiao.find((x) => x.juese === juese)?.mingcheng}」视角`);
}

/* ===================== 全网状态 ===================== */
const jiedianLiebiao = ref([]);
const quanwangYizhi = ref(false);
const zuiGaoKuai = ref(0);
const zuihouShuaxin = ref('');
const zhuangtaiJiazaiZhong = ref(false);

const zaixianShu = computed(() => jiedianLiebiao.value.filter((xiang) => xiang.zaixian).length);
const yichangJiedian = computed(() => jiedianLiebiao.value.filter((xiang) => !xiang.zaixian || !xiang.valid));

/* ===== 创新9：事中风险预警（重复流转 / 时间倒挂 / 环节缺失 / 哈希分叉） ===== */
const dangqianQukuai = ref([]); // 当前视图账本（可能被注入异常）；真实账本始终在后端
const zhuruLeixing = ref(''); // 当前注入的异常类型：'' 表示无
const zhuruLeixingMing = computed(() => ({
  chongfu: '同一批次重复流转',
  daogua: '节点时间倒挂',
  queshi: '相邻环节缺少记录',
  quanbu: '全部异常',
}[zhuruLeixing.value] || '未知'));
const yujingLieBiao = computed(() =>
  jianceFengxian({
    qukuaiLiebiao: dangqianQukuai.value,
    jiedianLiebiao: jiedianLiebiao.value,
    quanwangYizhi: quanwangYizhi.value,
  }),
);
const fengxianTongjiJieguo = computed(() => fengxianTongji(yujingLieBiao.value));
// 界面统一用「正常 / 待核实 / 异常」三档展示
const sanjiTongjiJieguo = computed(() => ({
  zhengchang: yujingLieBiao.value.filter((x) => x.sanji?.lei === 'zhengchang').length,
  daishishi: yujingLieBiao.value.filter((x) => x.sanji?.lei === 'daishishi').length,
  yichang: yujingLieBiao.value.filter((x) => x.sanji?.lei === 'yichang').length,
}));
const youFengxian = computed(() => yujingLieBiao.value.length > 0);
// 告警总数 = 原有节点异常 + 业务风险预警
const tongzhiShu = computed(
  () => yichangJiedian.value.length + (jiedianLiebiao.value.length && !quanwangYizhi.value ? 1 : 0) + yujingLieBiao.value.length,
);

// 拉取账本并做风险检测；注入类型非空时在副本上制造异常用于演示
async function jiazaiFengxian() {
  try {
    const jieguo = await huoquQukuaiLiebiao();
    dangqianQukuai.value = jieguo.qukuaiLiebiao || [];
  } catch (err) {
    dangqianQukuai.value = [];
  }
}
function zhuruYichangShiyan(leixing) {
  if (!dangqianQukuai.value.length) {
    ElMessage.warning('账本尚未加载，请稍后再试');
    return;
  }
  zhuruLeixing.value = leixing;
  // 注入只改视图数据：用副本替换账本，触发风险规则；真实账本始终在后端，恢复时重新拉取
  dangqianQukuai.value = zhuruYichang(dangqianQukuai.value, leixing);
  const shu = fengxianTongjiJieguo.value;
  ElMessage.warning(`已注入异常，检测到 ${shu.zong} 条风险预警（异常 ${sanjiTongjiJieguo.value.yichang}）`);
}
async function huifuZhenshiShuju() {
  zhuruLeixing.value = '';
  await jiazaiFengxian();
  ElMessage.success('已恢复链上真实数据，风险预警已清除');
}

async function jiazaiZhuangtai() {
  zhuangtaiJiazaiZhong.value = true;
  try {
    const jieguo = await huoquJiedianZhuangtai();
    jiedianLiebiao.value = jieguo.jiedianLiebiao || [];
    quanwangYizhi.value = !!jieguo.quanwangYizhi;
    zuiGaoKuai.value = Math.max(0, ...jiedianLiebiao.value.map((xiang) => xiang.blockCount || 0));
    zuihouShuaxin.value = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  } catch (err) {
    jiedianLiebiao.value = [];
    quanwangYizhi.value = false;
  } finally {
    zhuangtaiJiazaiZhong.value = false;
  }
}

// 侧边栏刷新按钮发出信号后，驾驶舱整体响应（不再只有监控页响应）
watch(syQuanwangShuaxinXinhao, async () => {
  syQuanwangShuaxinZhong.value = true;
  await jiazaiZhuangtai();
  syQuanwangShuaxinZhong.value = false;
});

async function tongbuJiedian(juese) {
  try {
    const jieguo = await chufaJiedianTongbu(juese);
    ElMessage.success(jieguo.xiaoxi || `${juese} 已触发同步`);
    setTimeout(jiazaiZhuangtai, 1200);
  } catch (err) {
    ElMessage.error(err.message);
  }
}

/* ===================== 创新1：全网健康度评分（0-100） ===================== */
const jiankangFen = computed(() => {
  if (!jiedianLiebiao.value.length) return 0;
  const zaiXianBi = zaixianShu.value / jiedianLiebiao.value.length;
  const youXiaoBi = jiedianLiebiao.value.filter((x) => x.valid).length / jiedianLiebiao.value.length;
  const yiZhiFen = quanwangYizhi.value ? 1 : 0.4;
  const jiChu = (zaiXianBi * 0.4 + youXiaoBi * 0.3 + yiZhiFen * 0.3) * 100;
  // 事中风险预警纳入健康度：每条高危 -12 / 中危 -7 / 低危 -3
  const kou = fengxianKoufen(yujingLieBiao.value);
  return Math.max(0, Math.round(jiChu - kou));
});
const jiankangDengji = computed(() => {
  if (jiankangFen.value >= 90) return { wen: '运行卓越', se: '#31e0c8' };
  if (jiankangFen.value >= 70) return { wen: '运行良好', se: '#3ea0ff' };
  if (jiankangFen.value >= 40) return { wen: '需要关注', se: '#ffc857' };
  return { wen: '存在异常', se: '#ff5f6d' };
});
// SVG 环形进度（半径 26，周长 ≈ 163.4）
const jiankangHuanZhouchang = 2 * Math.PI * 26;
const jiankangHuanPianyi = computed(() => jiankangHuanZhouchang * (1 - jiankangFen.value / 100));

/* ===================== 创新2：实时区块活动流 ===================== */
const huodongLieBiao = ref([]);
const huodongKai = ref(false);
async function jiazaiHuodong() {
  try {
    const jieguo = await huoquQukuaiLiebiao();
    const qukuai = jieguo.qukuaiLiebiao || [];
    huodongLieBiao.value = [...qukuai]
      .filter((xiang) => xiang.index > 0)
      .reverse()
      .slice(0, 8);
  } catch (err) {
    huodongLieBiao.value = [];
  }
}

/* ===================== 创新3：溯源搜索历史（本地持久化） ===================== */
const LISHI_KEY = 'sy-sousuo-lishi';
const sousuoLiShi = ref([]);
function jiazaiLiShi() {
  try { sousuoLiShi.value = JSON.parse(localStorage.getItem(LISHI_KEY) || '[]'); } catch { sousuoLiShi.value = []; }
}
function jiluLiShi(ma) {
  sousuoLiShi.value = [ma, ...sousuoLiShi.value.filter((xiang) => xiang !== ma)].slice(0, 6);
  localStorage.setItem(LISHI_KEY, JSON.stringify(sousuoLiShi.value));
}
function qingkongLiShi() {
  sousuoLiShi.value = [];
  localStorage.removeItem(LISHI_KEY);
}
function chongyongLiShi(ma) {
  souSuoMa.value = ma;
  zhixingSousuo();
}

/* ===================== 创新6：四套主题 = 四套界面场景 ===================== */
const ZHUTI_KEY = 'sy-zhuti';
/* 每套主题自带「迷你界面预览」所需的真实场景色，切换前即可看出差异 */
const zhuTiLieBiao = [
  {
    id: 'qingxin', ming: '清新薄荷', fu: '白玻璃 · 薄荷细网格',
    se: '#12b39c', se2: '#0e9f8e', ding: '#ffffff', ce: '#f6fcfa', di: '#eef7f4', kapian: '#ffffff',
  },
  {
    id: 'tiankong', ming: '晴空蓝', fu: '深蓝指挥栏 · 云光渐变',
    se: '#2f96e0', se2: '#0f5fa8', ding: '#0f5fa8', ce: '#0d5ea8', di: '#dceefc', kapian: '#ffffff',
  },
  {
    id: 'nuanyang', ming: '暖阳橙', fu: '落日顶栏 · 奶油纸纹',
    se: '#f0a544', se2: '#d97018', ding: '#d97018', ce: '#fff2e0', di: '#fff3e6', kapian: '#fffaf1',
  },
  {
    id: 'shenye', ming: '深夜蓝', fu: '深空霓虹 · 暗色玻璃',
    se: '#31e0c8', se2: '#3ea0ff', ding: '#0d1b33', ce: '#0a162c', di: '#071022', kapian: '#0d1b33',
  },
];
const _cunChuZhuTi = localStorage.getItem(ZHUTI_KEY);
const dangqianZhuTi = ref(zhuTiLieBiao.some((x) => x.id === _cunChuZhuTi) ? _cunChuZhuTi : 'qingxin');
const zhuTiPeizhi = computed(
  () => zhuTiLieBiao.find((x) => x.id === dangqianZhuTi.value) || zhuTiLieBiao[0],
);
/* 主题切换过场横幅：让换肤这件事「被看见」 */
const guoChangZhuTi = ref(null);
let guoChangDingShiQi = null;
function yingyongZhuTi() {
  document.documentElement.setAttribute('data-sy-zhuti', dangqianZhuTi.value);
}
function qiehuanZhuTi(id) {
  const muon = zhuTiLieBiao.find((x) => x.id === id);
  if (!muon) return;
  if (id === dangqianZhuTi.value) return;
  dangqianZhuTi.value = id;
  localStorage.setItem(ZHUTI_KEY, id);
  yingyongZhuTi();
  guoChangZhuTi.value = muon;
  clearTimeout(guoChangDingShiQi);
  guoChangDingShiQi = setTimeout(() => { guoChangZhuTi.value = null; }, 1900);
  ElMessage.success(`已切换至「${muon.ming}」主题`);
}
function xiaYiGeZhuTi() {
  const i = zhuTiLieBiao.findIndex((x) => x.id === dangqianZhuTi.value);
  qiehuanZhuTi(zhuTiLieBiao[(i + 1) % zhuTiLieBiao.length].id);
}

/* ===================== 创新9：悬浮快捷切换舱（切页面 / 切颜色） ===================== */
const kuaiJieCangZhanKai = ref(false);
const yeMianKuaiJie = [
  { path: '/jiankong', ming: '节点监控', icon: Monitor },
  { path: '/luru', ming: '流转存证', icon: EditPen },
  { path: '/chaxun', ming: '溯源验真', icon: Search },
  { path: '/zhaohui', ming: '批次召回', icon: Collection },
];

/* ===================== 创新10：溯源凭证导出（Canvas 生成 PNG） ===================== */
function daoChuPingZheng() {
  const jieguo = souSuoJieguo.value;
  if (!jieguo) { ElMessage.warning('请先搜索一个溯源码'); return; }
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');
  const font = '"PingFang SC", "Microsoft YaHei", sans-serif';

  // 底纹与网格
  const bg = ctx.createLinearGradient(0, 0, 900, 560);
  bg.addColorStop(0, '#f2fbf8');
  bg.addColorStop(1, '#e4f3ef');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 560);
  ctx.strokeStyle = 'rgba(19,148,128,0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 900; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 560); ctx.stroke(); }
  for (let y = 0; y <= 560; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(900, y); ctx.stroke(); }
  // 双层边框 + 顶部色带
  ctx.strokeStyle = '#12b39c';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 852, 512);
  ctx.strokeStyle = 'rgba(19,148,128,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, 832, 492);
  ctx.fillStyle = '#12b39c';
  ctx.fillRect(24, 24, 852, 10);

  // 标题
  ctx.fillStyle = '#16332e';
  ctx.font = `bold 34px ${font}`;
  ctx.fillText('跨境商品溯源存证凭证', 70, 108);
  ctx.fillStyle = '#5c7e77';
  ctx.font = `14px ${font}`;
  ctx.fillText('BLOCKCHAIN TRACEABILITY & EVIDENCE CERTIFICATE', 72, 136);
  ctx.strokeStyle = 'rgba(19,148,128,0.3)';
  ctx.beginPath(); ctx.moveTo(70, 158); ctx.lineTo(830, 158); ctx.stroke();

  // 字段
  const zuihou = jieguo.shijianzhou?.at(-1) || {};
  const ziDuan = [
    ['商品名称', jieguo.shangpinXinxi?.shangpinMingcheng || '跨境商品'],
    ['溯源码', jieguo.suyuanMa || '-'],
    ['流转环节数', `${jieguo.shijianzhou?.length || 0} 条链上记录`],
    ['最新环节', zuihou.huanjieMingcheng || '-'],
    ['链上存证哈希', syDuanHaxi(zuihou.qukuaiHash || '', 20, 10)],
    ['签发时间', new Date().toLocaleString('zh-CN', { hour12: false })],
  ];
  ziDuan.forEach(([k, v], i) => {
    const y = 204 + i * 46;
    ctx.fillStyle = '#5c7e77';
    ctx.font = `14px ${font}`;
    ctx.fillText(k, 72, y);
    ctx.fillStyle = '#16332e';
    ctx.font = `bold 20px ${font}`;
    ctx.fillText(String(v).slice(0, 52), 208, y);
  });

  // 验真印章
  ctx.save();
  ctx.translate(730, 412);
  ctx.rotate(-0.18);
  ctx.strokeStyle = '#d9534f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#d9534f';
  ctx.font = `bold 21px ${font}`;
  ctx.fillText('链上已验真', -53, 7);
  ctx.restore();

  // 页脚
  ctx.fillStyle = '#5c7e77';
  ctx.font = `13px ${font}`;
  ctx.fillText('本凭证由自贸港跨境电商溯源与存证系统生成 · 数据来源于三节点联盟链账本', 72, 490);
  ctx.fillStyle = '#0e9f8e';
  ctx.font = `12px ${font}`;
  ctx.fillText('哈希可在区块浏览器中逐块核对 · 凭证内容随链上账本实时变化', 72, 515);

  const a = document.createElement('a');
  a.download = `溯源凭证_${jieguo.suyuanMa || 'export'}.png`;
  a.href = canvas.toDataURL('image/png');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  ElMessage.success('溯源凭证已导出为 PNG 图片');
}

/* ===================== 创新11：一键演示导览（答辩展示模式） ===================== */
const daoLanKai = ref(false);
const daoLanBu = ref(0);
const daoLanNeiRong = [
  {
    path: '/jiankong', biaoti: '① 三节点联盟链监控',
    shuo: '供应商、物流、海关三个节点通过 P2P 网络实时同步账本，链状态条展示最高块高与全网一致性。',
    an: '看右上角健康度评分环，点击任意节点可触发同步。',
  },
  {
    path: '/luru', biaoti: '② 跨境流转与签名存证',
    shuo: '按供应商 → 物流 → 海关的角色分级签名，每一步操作都会生成区块并广播到全部节点。',
    an: '切换右上角的操作角色，体验不同权限的签名上链。',
  },
  {
    path: '/chaxun', biaoti: '③ 全链溯源与验真',
    shuo: '输入溯源码即可聚合三节点账本，还原商品全生命周期时间轴，并校验签名与单证真伪。',
    an: '顶部全局搜索支持回车快速验真，结果可导出凭证。',
  },
  {
    path: null, biaoti: '④ 防篡改实验室',
    shuo: '在区块浏览器中选中一个区块，点击「模拟篡改」，亲眼看到从该块开始后继哈希链全部断裂。',
    an: '点击顶部工具栏的链条图标即可打开浏览器，演示后记得恢复。',
  },
  {
    path: '/zhaohui', biaoti: '⑤ 批次召回（创新点）',
    shuo: '把溯源记录用于批次追踪和召回：选问题批次，一键回溯链上流向哪些仓、关联哪些订单，辅助精准召回。',
    an: '选择批次后点「一键召回分析」，可导出召回单。',
  },
];
function yingyongDaoLanBu() {
  const xiang = daoLanNeiRong[daoLanBu.value];
  if (!xiang) return;
  if (xiang.path) router.push(xiang.path);
  if (daoLanBu.value === 3) nextTick(() => dakaiQuKuaiLiuLan());
}
function kaiQiDaoLan() {
  daoLanBu.value = 0;
  daoLanKai.value = true;
  yingyongDaoLanBu();
}
function daoLanXiaYiBu() {
  if (daoLanBu.value >= daoLanNeiRong.length - 1) {
    daoLanKai.value = false;
    ElMessage.success('演示导览已结束，祝展示顺利');
    return;
  }
  daoLanBu.value += 1;
  yingyongDaoLanBu();
}
function daoLanShangYiBu() {
  if (daoLanBu.value === 0) return;
  daoLanBu.value -= 1;
  yingyongDaoLanBu();
}

/* ===================== 创新7：链式区块浏览器 ===================== */
const qukuaiLiuLanQi = ref(null);
const qukuaiLiuLanKai = ref(false);
function dakaiQuKuaiLiuLan() {
  qukuaiLiuLanKai.value = true;
  nextTick(() => qukuaiLiuLanQi.value?.open());
}

/* ===================== 创新8：可信度与旅程面板 ===================== */
const keXinDuKai = ref(false);
const lvJingKai = ref(false);
function dakaiKeXinDu() {
  if (!souSuoJieguo.value) { ElMessage.warning('请先在顶部搜索一个溯源码'); return; }
  keXinDuKai.value = true;
}
function dakaiLvJing() {
  if (!souSuoJieguo.value) { ElMessage.warning('请先在顶部搜索一个溯源码'); return; }
  lvJingKai.value = true;
}

/* ===================== 创新4：全屏专注模式 ===================== */
const quanPingZhuanZhu = ref(false);
async function qiehuanQuanPing() {
  quanPingZhuanZhu.value = !quanPingZhuanZhu.value;
  try {
    if (quanPingZhuanZhu.value) await document.documentElement.requestFullscreen?.();
    else if (document.fullscreenElement) await document.exitFullscreen?.();
  } catch { /* 浏览器拒绝时仍应用界面级专注布局 */ }
  ElMessage.info(quanPingZhuanZhu.value ? '已进入全屏专注模式' : '已退出全屏专注模式');
}

/* ===================== 创新5：快捷键帮助面板 ===================== */
const bangZhuMianBan = ref(false);
const kuaijieJianLieBiao = [
  { jian: '⌘ / Ctrl + K', shuo: '打开命令面板' },
  { jian: '⌘ / Ctrl + B', shuo: '折叠 / 展开侧边栏' },
  { jian: '⌘ / Ctrl + F', shuo: '全屏专注模式' },
  { jian: '⌘ / Ctrl + R', shuo: '刷新全网状态' },
  { jian: '⌘ / Ctrl + T', shuo: '轮换下一套主题配色' },
  { jian: '⌘ / Ctrl + G', shuo: '开启一键演示导览' },
  { jian: '⌘ / Ctrl + /', shuo: '显示快捷键帮助' },
  { jian: '1 / 2 / 3 / 4', shuo: '快速切换四个业务页面' },
  { jian: 'Esc', shuo: '关闭弹窗与面板' },
];

/* ===================== 实时时钟 ===================== */
const dangqianShijian = ref('');
let shiZhongDingShiQi = null;
let huodongDingShiQi = null;
function gengxinShijian() {
  dangqianShijian.value = new Date().toLocaleTimeString('zh-CN', { hour12: false });
}

/* ===================== 全局溯源搜索 ===================== */
const souSuoMa = ref('');
const souSuoJieguo = ref(null);
const souSuoZhong = ref(false);
const souSuoKai = ref(false);
let sousuoDingShiQi = null;

async function zhixingSousuo() {
  const ma = souSuoMa.value.trim();
  if (!ma) { ElMessage.warning('请输入溯源码'); return; }
  souSuoZhong.value = true;
  souSuoKai.value = true;
  try {
    const jieguo = await chaxunSuyuanShijianzhou(ma);
    souSuoJieguo.value = jieguo;
    jiluLiShi(ma);
    if (!jieguo.shijianzhou?.length) ElMessage.info('该溯源码暂无流转记录');
  } catch (err) {
    souSuoJieguo.value = null;
    ElMessage.error(err.message);
  } finally {
    souSuoZhong.value = false;
  }
}

function kunSuoKaiShiShuru() {
  clearTimeout(sousuoDingShiQi);
  souSuoKai.value = true;
}
function kunSuoLiKai() {
  sousuoDingShiQi = setTimeout(() => { souSuoKai.value = false; }, 220);
}
function chakanWanzhengZhouqi() {
  souSuoKai.value = false;
  router.push({ path: '/chaxun', query: { ma: souSuoMa.value.trim() } });
}

/* ===================== 命令面板 ===================== */
const minglingBan = ref(false);
const minglingGuanjianzi = ref('');
const minglingXuanzhong = ref(0);
const souSuoShuruKuang = ref(null);

const minglingLieBiao = computed(() => {
  const guanjianzi = minglingGuanjianzi.value.trim().toLowerCase();
  const quanbu = [
    { biaoti: '联盟链节点监控', fu: '查看三节点健康与全网一致性', icon: Monitor, jian: '1', path: '/jiankong' },
    { biaoti: '跨境流转与存证', fu: '商品建档 · 签名上链 · 单证上传', icon: EditPen, jian: '2', path: '/luru' },
    { biaoti: '扫码溯源与验真', fu: '全链时间轴 · 签名与单证验真', icon: Search, jian: '3', path: '/chaxun' },
    { biaoti: '跨境商品批次召回', fu: '批次追踪 · 流向仓库与关联订单定位', icon: Collection, jian: '4', path: '/zhaohui' },
    { biaoti: '刷新全网状态', fu: '重新巡检所有链节点', icon: Refresh, jian: 'R', dongzuo: 'shuaxin' },
    { biaoti: '同步所有节点', fu: '向健康节点拉取最新账本', icon: Connection, jian: 'S', dongzuo: 'tongbu' },
    { biaoti: '切换操作角色', fu: `当前：${juesePeizhi.value.mingcheng}`, icon: Operation, jian: 'Q', dongzuo: 'juese' },
    { biaoti: '实时区块活动流', fu: `最近出块动态 · ${huodongLieBiao.value.length} 条`, icon: TrendCharts, jian: 'A', dongzuo: 'huodong' },
    { biaoti: '链式区块浏览器', fu: '哈希衔接校验 · 篡改断裂定位', icon: Connection, jian: 'B', dongzuo: 'qukuai' },
    { biaoti: '溯源可信度评分', fu: '五维度雷达 · 量化商品可信度', icon: DataLine, jian: 'K', dongzuo: 'kexindu' },
    { biaoti: '供应链流转旅程', fu: '工厂→保税仓→海关可视化', icon: Aim, jian: 'L', dongzuo: 'lvjing' },
    { biaoti: '切换主题配色', fu: `当前：${zhuTiPeizhi.value.ming} · 4 套可选`, icon: Sunny, jian: 'T', dongzuo: 'zhuti' },
    { biaoti: '全屏专注模式', fu: '沉浸查看当前业务页面', icon: FullScreen, jian: 'F', dongzuo: 'quanping' },
    { biaoti: '一键演示导览', fu: '自动串联三大场景 · 答辩展示', icon: Compass, jian: 'G', dongzuo: 'daolan' },
    { biaoti: '快捷键帮助', fu: '查看全部键盘快捷键', icon: QuestionFilled, jian: '?', dongzuo: 'bangzhu' },
  ];
  if (!guanjianzi) return quanbu;
  return quanbu.filter(
    (xiang) => xiang.biaoti.toLowerCase().includes(guanjianzi) || xiang.fu.toLowerCase().includes(guanjianzi),
  );
});

watch(minglingGuanjianzi, () => { minglingXuanzhong.value = 0; });

function dakaiMinglingBan() {
  minglingBan.value = true;
  minglingGuanjianzi.value = '';
  minglingXuanzhong.value = 0;
  nextTick(() => souSuoShuruKuang.value?.focus());
}

function zhixingMingling(xiang) {
  if (!xiang) return;
  minglingBan.value = false;
  if (xiang.path) { router.push(xiang.path); return; }
  if (xiang.dongzuo === 'shuaxin') { syChufaQuanwangShuaxin(); return; }
  if (xiang.dongzuo === 'tongbu') {
    jiedianLiebiao.value.forEach((jiedian) => { if (jiedian.zaixian) tongbuJiedian(jiedian.juese); });
    return;
  }
  if (xiang.dongzuo === 'juese') {
    const liebiao = jueseXuanxiangLiebiao;
    const dangqian = liebiao.findIndex((x) => x.juese === dangqianJuese.value);
    qiehuanJuese(liebiao[(dangqian + 1) % liebiao.length].juese);
  }
  if (xiang.dongzuo === 'huodong') { huodongKai.value = true; jiazaiHuodong(); }
  if (xiang.dongzuo === 'qukuai') { dakaiQuKuaiLiuLan(); }
  if (xiang.dongzuo === 'kexindu') { dakaiKeXinDu(); }
  if (xiang.dongzuo === 'lvjing') { dakaiLvJing(); }
  if (xiang.dongzuo === 'zhuti') { kuaiJieCangZhanKai.value = true; }
  if (xiang.dongzuo === 'quanping') { qiehuanQuanPing(); }
  if (xiang.dongzuo === 'bangzhu') { bangZhuMianBan.value = true; }
  if (xiang.dongzuo === 'daolan') { kaiQiDaoLan(); }
}

function minglingAnjian(event) {
  if (minglingLieBiao.value.length === 0) return;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    minglingXuanzhong.value = (minglingXuanzhong.value + 1) % minglingLieBiao.value.length;
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    minglingXuanzhong.value = (minglingXuanzhong.value - 1 + minglingLieBiao.value.length) % minglingLieBiao.value.length;
  } else if (event.key === 'Enter') {
    event.preventDefault();
    zhixingMingling(minglingLieBiao.value[minglingXuanzhong.value]);
  }
}

function quanjuAnjian(event) {
  const jian = event.key.toLowerCase();
  const zuhe = event.ctrlKey || event.metaKey;
  if (zuhe && jian === 'k') { event.preventDefault(); dakaiMinglingBan(); return; }
  if (zuhe && jian === 'b') { event.preventDefault(); qiehuanCeBian(); return; }
  if (zuhe && jian === 'f') { event.preventDefault(); qiehuanQuanPing(); return; }
  if (zuhe && jian === 'r') { event.preventDefault(); syChufaQuanwangShuaxin(); return; }
  if (zuhe && jian === 't') { event.preventDefault(); xiaYiGeZhuTi(); return; }
  if (zuhe && jian === 'g') { event.preventDefault(); kaiQiDaoLan(); return; }
  if (zuhe && event.key === '/') { event.preventDefault(); bangZhuMianBan.value = true; return; }
  if (!zuhe && ['1', '2', '3', '4'].includes(event.key)) {
    const mutao = ['/jiankong', '/luru', '/chaxun', '/zhaohui'];
    if (route.path !== mutao[Number(event.key) - 1]) router.push(mutao[Number(event.key) - 1]);
  }
}

/* ===================== 标题与生命周期 ===================== */
const dangqianBiaoti = computed(() => route.meta.biaoti || '自贸港跨境溯源存证系统');
// 公网演示模式标识：请求层探测到后端不可用后自动置位，顶部显示角标
const yanshiMoShi = ref(false);
function gengxinYanshiBiao() {
  yanshiMoShi.value = shiFouYanshiMoShi();
}
const dangqianFuBiaoti = computed(() => ({
  '/jiankong': '实时监控三大联盟链节点的出块、哈希与同步状态',
  '/luru': '商品建档 · 分级签名上链 · 单证存证',
  '/chaxun': '输入溯源码查看全生命周期流转与验真',
  '/zhaohui': '把溯源记录用于批次追踪和召回 · 流向仓库与关联订单定位',
}[route.path] || '基于区块链的自贸港跨境电商溯源与存证系统'));

onMounted(() => {
  yingyongZhuTi();
  gengxinShijian();
  jiazaiLiShi();
  jiazaiHuodong();
  shiZhongDingShiQi = setInterval(gengxinShijian, 1000);
  huodongDingShiQi = setInterval(jiazaiHuodong, 30000); // 每 30 秒刷新活动流
  jiazaiZhuangtai();
  jiazaiFengxian(); // 加载账本并执行风险检测
  // 请求完成后再判定演示模式（此时请求层已完成后端探测）
  setTimeout(gengxinYanshiBiao, 800);
  window.addEventListener('keydown', quanjuAnjian);
});

onUnmounted(() => {
  clearInterval(shiZhongDingShiQi);
  clearInterval(huodongDingShiQi);
  clearTimeout(sousuoDingShiQi);
  clearTimeout(guoChangDingShiQi);
  window.removeEventListener('keydown', quanjuAnjian);
});
</script>

<template>
  <el-container
    class="jiaShiKuangJia sy-jiashi-wangge"
    :class="{ 'quanPingZhuanZhu': quanPingZhuanZhu }"
  >
    <!-- 智能侧边栏（折叠状态双向联动） -->
    <el-aside
      class="ceBianQu"
      :width="ceBianZhanKai ? '246px' : '68px'"
    >
      <Cebianlan
        :zhan-kai="ceBianZhanKai"
        :jiedian-liebiao="jiedianLiebiao"
        :dangqian-juese="dangqianJuese"
        :quanwang-yizhi="quanwangYizhi"
        @qiehuan="qiehuanCeBian"
      />
    </el-aside>

    <el-container class="zhuQu">
      <!-- 顶部指挥栏 -->
      <el-header class="zhiHuiLan">
        <div class="zuoCe">
          <button class="sy-zhedie-anniu" :title="ceBianZhanKai ? '收起侧边栏' : '展开侧边栏'" @click="qiehuanCeBian">
            <el-icon><Fold v-if="ceBianZhanKai" /><Expand v-else /></el-icon>
          </button>
          <div class="mianBaoXie">
            <span class="xiTongMing">溯源驾驶舱</span>
            <span class="fenGeFu">/</span>
            <span class="dangqianYe">{{ dangqianBiaoti }}</span>
            <span v-if="yanshiMoShi" class="yanshiBiao" title="公网演示模式：数据来自内置真实账本，写操作仅本地生效">演示模式</span>
          </div>
        </div>

        <!-- 全局溯源搜索 -->
        <div class="zhongJian souSuoQu" @mouseleave="kunSuoLiKai">
          <el-input
            v-model="souSuoMa"
            placeholder="输入溯源码，回车快速验真  ⏎"
            clearable
            @focus="kunSuoKaiShiShuru"
            @input="kunSuoKaiShiShuru"
            @keyup.enter="zhixingSousuo"
          >
            <template #prefix><el-icon><SearchIcon /></el-icon></template>
          </el-input>
          <transition name="sy-danru">
            <div v-if="souSuoKai && !souSuoMa && sousuoLiShi.length" class="souSuoJieguoKuang sy-jiashi-kapian">
              <div class="lishiTou">
                <span><el-icon><Clock /></el-icon> 最近溯源</span>
                <button @click="qingkongLiShi"><el-icon><Delete /></el-icon> 清空</button>
              </div>
              <div v-for="ma in sousuoLiShi" :key="ma" class="lishiXiang" @click="chongyongLiShi(ma)">
                <el-icon><SearchIcon /></el-icon><code class="sy-dengkuan">{{ ma }}</code>
              </div>
            </div>
          </transition>
          <transition name="sy-danru">
            <div v-if="souSuoKai && (souSuoMa || souSuoJieguo)" class="souSuoJieguoKuang sy-jiashi-kapian">
              <div v-if="souSuoZhong" class="souSuoZhuangTai">
                <el-icon class="is-loading"><Refresh /></el-icon> 正在跨链聚合时间轴…
              </div>
              <template v-else-if="souSuoJieguo">
                <div class="jieguoTou">
                  <span class="jieguoBiaoti">{{ souSuoJieguo.shangpinXinxi?.shangpinMingcheng || '跨境商品' }}</span>
                  <el-tag size="small" type="success" effect="dark">共 {{ souSuoJieguo.shijianzhou?.length || 0 }} 条流转</el-tag>
                </div>
                <div class="jieguoHang">
                  <span>溯源码</span><code class="sy-dengkuan">{{ souSuoJieguo.suyuanMa }}</code>
                </div>
                <div class="jieguoHang">
                  <span>最新环节</span><span>{{ souSuoJieguo.shijianzhou?.at(-1)?.huanjieMingcheng || '-' }}</span>
                </div>
                <div class="jieguoHang">
                  <span>区块链存证</span><code class="sy-dengkuan">{{ syDuanHaxi(souSuoJieguo.shijianzhou?.at(-1)?.qukuaiHash || '') }}</code>
                </div>
                <div class="jieguoKuaiJie">
                  <button class="kuaiJieAn" @click="dakaiKeXinDu"><el-icon><DataLine /></el-icon> 可信度评分</button>
                  <button class="kuaiJieAn" @click="dakaiLvJing"><el-icon><Aim /></el-icon> 流转旅程</button>
                  <button class="kuaiJieAn" @click="dakaiQuKuaiLiuLan"><el-icon><Connection /></el-icon> 区块校验</button>
                  <button class="kuaiJieAn" @click="daoChuPingZheng"><el-icon><Document /></el-icon> 导出凭证</button>
                </div>
                <el-button class="chakanAnniu" type="primary" size="small" @click="chakanWanzhengZhouqi">
                  查看完整时间轴 →
                </el-button>
              </template>
              <div v-else class="souSuoZhuangTai">按回车发起全链溯源查询</div>
            </div>
          </transition>
        </div>

        <div class="youCe">
          <!-- 角色视角 -->
          <el-dropdown trigger="click" @command="qiehuanJuese">
            <button class="jueseAnniu">
              <span class="jueseDian"></span>
              <span>{{ juesePeizhi.mingcheng }}</span>
              <el-icon><ArrowDown /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="xiang in jueseXuanxiangLiebiao"
                  :key="xiang.juese"
                  :command="xiang.juese"
                  :disabled="xiang.juese === dangqianJuese"
                >
                  <div class="jueseXuanXiang">
                    <strong>{{ xiang.mingcheng }}</strong>
                    <small>{{ xiang.jiedianShuoming }}</small>
                  </div>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <!-- 告警中心 -->
          <el-popover placement="bottom-end" :width="300" trigger="click">
            <template #reference>
              <button class="tongzhiAnniu" title="链上告警中心">
                <el-icon><Bell /></el-icon>
                <span v-if="tongzhiShu" class="tongzhiJiao">{{ tongzhiShu }}</span>
              </button>
            </template>
            <div class="tongzhiMianban">
              <div class="tongzhiBiaoti">
                链上告警中心
                <span v-if="youFengxian" class="fengxianJiao">事中预警 {{ fengxianTongjiJieguo.zong }}</span>
              </div>
              <template v-if="tongzhiShu === 0">
                <div class="tongzhiKong"><el-icon><CircleCheck /></el-icon> 全网运行正常，暂无告警</div>
              </template>
              <template v-else>
                <!-- 事中业务风险预警 -->
                <div
                  v-for="xiang in yujingLieBiao"
                  :key="xiang.id"
                  class="tongzhiXiang fengxianXiang"
                  :class="'dengji-' + xiang.dengji"
                >
                  <el-icon class="jinggaoSe"><WarningFilled /></el-icon>
                  <div class="tongzhiWenBen">
                    <strong>
                      <span class="dengjiBiao" :style="{ background: xiang.sanji?.se || '#e6a23c' }">{{ xiang.sanji?.wen || '待核实' }}</span>
                      {{ xiang.leixing }}
                    </strong>
                    <small class="fengxianYuan">{{ xiang.yan }}</small>
                    <small class="fengxianShijian">{{ xiang.shijian }}</small>
                  </div>
                </div>
                <!-- 原有节点异常告警 -->
                <div v-for="xiang in yichangJiedian" :key="xiang.juese" class="tongzhiXiang">
                  <el-icon class="jinggaoSe"><WarningFilled /></el-icon>
                  <div class="tongzhiWenBen">
                    <strong>{{ xiang.juese }} 节点异常</strong>
                    <small>{{ xiang.zaixian ? '链校验未通过' : '节点离线' }}</small>
                  </div>
                  <el-button v-if="xiang.zaixian" size="small" @click="tongbuJiedian(xiang.juese)">同步</el-button>
                </div>
                <div v-if="!quanwangYizhi && jiedianLiebiao.length" class="tongzhiXiang">
                  <el-icon class="jinggaoSe"><WarningFilled /></el-icon>
                  <div class="tongzhiWenBen">
                    <strong>全网哈希不一致</strong>
                    <small>存在账本分叉，请检查节点同步</small>
                  </div>
                </div>
              </template>
            </div>
          </el-popover>

          <!-- 全网健康度评分环 -->
          <el-popover placement="bottom-end" :width="220" trigger="hover">
            <template #reference>
              <div class="jiankangHuan" :title="`全网健康度 ${jiankangFen} 分`">
                <svg viewBox="0 0 60 60" class="huanSvg">
                  <circle cx="30" cy="30" r="26" class="huanDi" />
                  <circle
                    cx="30" cy="30" r="26" class="huanXian"
                    :stroke="jiankangDengji.se"
                    :stroke-dasharray="jiankangHuanZhouchang"
                    :stroke-dashoffset="jiankangHuanPianyi"
                  />
                </svg>
                <span class="huanFen sy-kuaigao" :style="{ color: jiankangDengji.se }">{{ jiankangFen }}</span>
              </div>
            </template>
            <div class="jiankangXiangQing">
              <div class="xiangQingTou">全网健康度评估</div>
              <div class="xiangQingFen" :style="{ color: jiankangDengji.se }">{{ jiankangFen }} <small>/ 100</small></div>
              <div class="xiangQingJi">{{ jiankangDengji.wen }}</div>
              <div class="xiangQingTiao"><span>节点在线率 40%</span><el-progress :percentage="jiedianLiebiao.length ? Math.round(zaixianShu / jiedianLiebiao.length * 100) : 0" :show-text="false" :stroke-width="5" /></div>
              <div class="xiangQingTiao"><span>链校验通过 30%</span><el-progress :percentage="jiedianLiebiao.length ? Math.round(jiedianLiebiao.filter((x) => x.valid).length / jiedianLiebiao.length * 100) : 0" :show-text="false" :stroke-width="5" /></div>
              <div class="xiangQingTiao"><span>账本一致性 30%</span><el-progress :percentage="quanwangYizhi ? 100 : 40" :show-text="false" :stroke-width="5" /></div>
            </div>
          </el-popover>

          <!-- 风险预警实验室：一键注入业务异常 -->
          <el-popover placement="bottom-end" :width="310" trigger="click">
            <template #reference>
              <button
                class="gongjuAnniu"
                :class="{ 'daoLanZhong': !!zhuruLeixing }"
                :title="zhuruLeixing ? '风险预警进行中 · 点击管理' : '风险预警实验室 · 注入异常演示'"
              >
                <el-icon><WarningFilled /></el-icon>
                <span v-if="youFengxian" class="fengxianXiaoJiao">{{ fengxianTongjiJieguo.zong }}</span>
              </button>
            </template>
            <div class="fengxianShiyanShi">
              <div class="shiyanTou">
                <strong>风险预警实验室</strong>
                <small>从事后存证 → 事中异常提醒</small>
              </div>
              <div v-if="zhuruLeixing" class="shiyanZhuangTai">
                <el-icon class="jinggaoSe"><WarningFilled /></el-icon>
                已注入「{{ zhuruLeixingMing }}」，检测到 {{ fengxianTongjiJieguo.zong }} 条预警
              </div>
              <div class="shiyanAnniuZu">
                <button class="shiyanAnniu" @click="zhuruYichangShiyan('chongfu')">重复流转</button>
                <button class="shiyanAnniu" @click="zhuruYichangShiyan('daogua')">时间倒挂</button>
                <button class="shiyanAnniu" @click="zhuruYichangShiyan('queshi')">环节缺失</button>
                <button class="shiyanAnniu quan" @click="zhuruYichangShiyan('quanbu')">全部异常</button>
              </div>
              <button v-if="zhuruLeixing" class="shiyanHuifu" @click="huifuZhenshiShuju">
                <el-icon><Refresh /></el-icon> 恢复链上真实数据
              </button>
              <div class="shiyanShuo">注入仅作用于当前视图，点击恢复即可回到真实账本。</div>
            </div>
          </el-popover>

          <!-- 一键演示导览 -->
          <button class="gongjuAnniu" :class="{ 'daoLanZhong': daoLanKai }" title="一键演示导览 Ctrl+G" @click="kaiQiDaoLan">
            <el-icon><Compass /></el-icon>
          </button>

          <!-- 实时区块活动流 -->
          <button class="gongjuAnniu" title="实时区块活动流 Ctrl+A" @click="huodongKai = true; jiazaiHuodong()">
            <el-icon><TrendCharts /></el-icon>
          </button>

          <!-- 链式区块浏览器 -->
          <button class="gongjuAnniu" title="链式区块浏览器 · 哈希校验" @click="dakaiQuKuaiLiuLan">
            <el-icon><Connection /></el-icon>
          </button>

          <!-- 主题切换（打开悬浮切换舱） -->
          <button class="gongjuAnniu" :title="`当前主题：${zhuTiPeizhi.ming} · 点击切换`" @click="kuaiJieCangZhanKai = !kuaiJieCangZhanKai">
            <el-icon><Sunny /></el-icon>
          </button>

          <!-- 全屏专注 -->
          <button class="gongjuAnniu" :title="quanPingZhuanZhu ? '退出专注' : '全屏专注 Ctrl+F'" @click="qiehuanQuanPing">
            <el-icon><FullScreen /></el-icon>
          </button>

          <!-- 命令面板入口 -->
          <button class="minglingAnniu" title="命令面板 Ctrl+K" @click="dakaiMinglingBan">
            <el-icon><Operation /></el-icon>
            <span>命令</span>
            <kbd>⌘K</kbd>
          </button>

          <!-- 快捷键帮助 -->
          <button class="gongjuAnniu" title="快捷键帮助 Ctrl+/" @click="bangZhuMianBan = true">
            <el-icon><QuestionFilled /></el-icon>
          </button>

          <div class="shiZhong sy-kuaigao">{{ dangqianShijian }}</div>
        </div>
      </el-header>

      <!-- 链状态条 -->
      <div class="lianZhuangTaiTiao">
        <div class="zuoBiaoqian">
          <el-icon class="is-loading" v-if="zhuangtaiJiazaiZhong"><Refresh /></el-icon>
          <el-icon v-else><DataLine /></el-icon>
          <span>链上实时脉搏</span>
          <span class="fenGeXian"></span>
          <span class="biaoqianWen">最高块高 <b class="sy-kuaigao">#{{ zuiGaoKuai }}</b></span>
          <span class="biaoqianWen">刷新 {{ zuihouShuaxin || '--:--:--' }}</span>
        </div>
        <div class="jiedianMaiChong">
          <div
            v-for="xiang in jiedianLiebiao"
            :key="xiang.juese"
            class="jiedianDanYuan sy-cursor"
            :class="{ 'buJianKang': !xiang.zaixian || !xiang.valid }"
            :title="`点击触发 ${xiang.juese} 节点同步`"
            @click="tongbuJiedian(xiang.juese)"
          >
            <span class="sy-jiankang-dian" :class="{ lixian: !xiang.zaixian }"></span>
            <span class="danYuanMing">{{ xiang.juese }}</span>
            <span class="danYuanKuai sy-kuaigao">#{{ xiang.blockCount ?? '-' }}</span>
          </div>
        </div>
        <el-tag
          :type="quanwangYizhi ? 'success' : 'danger'"
          size="small"
          effect="dark"
          class="yizhiBiaoqian"
        >
          {{ quanwangYizhi ? '全网一致' : '账本分叉' }}
        </el-tag>
      </div>

      <el-main class="neiRongQu">
        <!-- 事中风险预警横幅：检测到风险时驾驶舱顶部标红 -->
        <transition name="sy-danru">
          <div v-if="youFengxian" class="fengxianHengfu">
            <div class="hengfuZuo">
              <el-icon class="hengfuTu"><WarningFilled /></el-icon>
              <div class="hengfuWen">
                <strong>检测到 {{ fengxianTongjiJieguo.zong }} 项业务风险</strong>
                <span>{{ yujingLieBiao[0]?.leixing }} · {{ yujingLieBiao[0]?.yan }}</span>
              </div>
            </div>
            <div class="hengfuYou">
              <span v-if="sanjiTongjiJieguo.yichang" class="hengfuPian gaowei">异常 {{ sanjiTongjiJieguo.yichang }}</span>
              <span v-if="sanjiTongjiJieguo.daishishi" class="hengfuPian zhongwei">待核实 {{ sanjiTongjiJieguo.daishishi }}</span>
              <button class="hengfuAnniu" @click="huifuZhenshiShuju">恢复真实数据</button>
            </div>
          </div>
        </transition>
        <transition name="sy-yemianqiehuan" mode="out-in">
          <router-view :key="route.path" />
        </transition>
      </el-main>
    </el-container>

    <!-- 命令面板 -->
    <el-dialog
      v-model="minglingBan"
      width="560px"
      align-center
      class="sy-mingling-mianban"
      :show-close="false"
      append-to-body
    >
      <div class="minglingTou">
        <el-input
          ref="souSuoShuruKuang"
          v-model="minglingGuanjianzi"
          placeholder="搜索页面或输入命令…"
          @keydown="minglingAnjian"
        >
          <template #prefix><el-icon><SearchIcon /></el-icon></template>
        </el-input>
      </div>
      <div class="minglingLieBiao">
        <div
          v-for="(xiang, index) in minglingLieBiao"
          :key="xiang.biaoti"
          class="sy-mingling-xiang"
          :class="{ xuanzhong: index === minglingXuanzhong }"
          @mouseenter="minglingXuanzhong = index"
          @click="zhixingMingling(xiang)"
        >
          <el-icon><component :is="xiang.icon" /></el-icon>
          <div class="minglingWenBen">
            <strong>{{ xiang.biaoti }}</strong>
            <small>{{ xiang.fu }}</small>
          </div>
          <span class="jian">{{ xiang.jian }}</span>
        </div>
        <div v-if="!minglingLieBiao.length" class="minglingKong">未找到匹配命令</div>
      </div>
      <div class="minglingDi">
        <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
        <span><kbd>↵</kbd> 执行</span>
        <span><kbd>Esc</kbd> 关闭</span>
      </div>
    </el-dialog>

    <!-- 实时区块活动流抽屉 -->
    <el-drawer
      v-model="huodongKai"
      title="实时区块活动流"
      direction="rtl"
      size="400px"
      class="huodongChouti"
    >
      <div class="huodongTou">
        <el-icon><TrendCharts /></el-icon>
        <span>最近 {{ huodongLieBiao.length }} 个出块 · 每 30 秒自动刷新</span>
      </div>
      <div class="huodongShijianzhou">
        <div v-for="(xiang, index) in huodongLieBiao" :key="xiang.hash || index" class="huodongXiang">
          <div class="huodongDian" :class="{ 'shouGe': index === 0 }"></div>
          <div class="huodongNeirong">
            <div class="huodongBiaoTi">
              <span class="kuaiHao sy-kuaigao">#{{ xiang.index }}</span>
              <span>{{ xiang.data?.huanjieMingcheng || (typeof xiang.data === 'string' ? xiang.data : '链上事件') }}</span>
            </div>
            <div class="huodongXinxi">
              <span><el-icon><Link /></el-icon> {{ syDuanHaxi(xiang.hash || '') }}</span>
              <span><el-icon><Timer /></el-icon> {{ new Date(xiang.timestamp).toLocaleTimeString('zh-CN', { hour12: false }) }}</span>
            </div>
            <div v-if="xiang.data?.suyuanMa" class="huodongMa">溯源码 {{ xiang.data.suyuanMa }}</div>
          </div>
        </div>
        <div v-if="!huodongLieBiao.length" class="huodongKong">暂无出块记录</div>
      </div>
    </el-drawer>

    <!-- 快捷键帮助面板 -->
    <el-dialog v-model="bangZhuMianBan" title="⌨ 键盘快捷键" width="420px" align-center class="bangZhuMianban">
      <div class="bangZhuLieBiao">
        <div v-for="xiang in kuaijieJianLieBiao" :key="xiang.jian" class="bangZhuXiang">
          <span>{{ xiang.shuo }}</span>
          <kbd>{{ xiang.jian }}</kbd>
        </div>
      </div>
      <div class="bangZhuDi">提示：命令面板（⌘K）支持中文模糊搜索所有操作</div>
    </el-dialog>

    <!-- 创新7：链式区块浏览器（哈希衔接校验） -->
    <QuKuaiLiuLanQi ref="qukuaiLiuLanQi" v-model:visible="qukuaiLiuLanKai" />

    <!-- 创新8：溯源可信度雷达评分 -->
    <el-drawer
      v-model="keXinDuKai"
      title="溯源可信度评估"
      direction="rtl"
      size="620px"
      class="chuangxinChouti"
    >
      <KeXinDuPingFen :jieguo="souSuoJieguo" />
    </el-drawer>

    <!-- 创新8：供应链流转旅程 -->
    <el-drawer
      v-model="lvJingKai"
      title="供应链流转旅程"
      direction="rtl"
      size="620px"
      class="chuangxinChouti"
    >
      <LiuZhuanLuJing :jieguo="souSuoJieguo" />
    </el-drawer>

    <!-- 创新9：悬浮快捷切换舱 —— 切页面 / 切颜色 -->
    <div class="kuaiJieCang" :class="{ 'zhanKai': kuaiJieCangZhanKai }">
      <transition name="sy-danru">
        <div v-if="kuaiJieCangZhanKai" class="kuaiJieCangMianban sy-jiashi-kapian">
          <div class="kcBiaoTou">
            <span><el-icon><Sunny /></el-icon> 外观与页面</span>
            <button @click="kuaiJieCangZhanKai = false"><el-icon><Close /></el-icon></button>
          </div>
          <!-- 主题配色 -->
          <div class="kcFenLei">主题配色 <small>点击即刻换肤</small></div>
          <div class="zhuTiXuanZe">
            <button
              v-for="zt in zhuTiLieBiao"
              :key="zt.id"
              class="zhuTiKa"
              :class="{ 'xuanZhong': dangqianZhuTi === zt.id }"
              :title="`切换到${zt.ming}：${zt.fu}`"
              @click="qiehuanZhuTi(zt.id)"
            >
              <!-- 迷你界面预览：顶栏 / 侧栏 / 背景 / 卡片 / 按钮，一眼看出差异 -->
              <span class="zhuTiYuLan" :style="{ background: zt.di, borderColor: zt.se }">
                <span class="ylDing" :style="{ background: zt.ding }"></span>
                <span class="ylCe" :style="{ background: zt.ce }"></span>
                <span class="ylNei">
                  <span
                    class="ylPian"
                    :style="{
                      background: zt.kapian,
                      borderTopColor: zt.id === 'tiankong' ? zt.se2 : 'transparent',
                      borderLeftColor: zt.id === 'nuanyang' ? zt.se2 : 'transparent',
                    }"
                  ></span>
                  <span class="ylAnniu" :style="{ background: zt.se2 }"></span>
                </span>
                <el-icon v-if="dangqianZhuTi === zt.id" class="ylGou"><CircleCheck /></el-icon>
              </span>
              <span class="zhuTiWen"><strong>{{ zt.ming }}</strong><small>{{ zt.fu }}</small></span>
            </button>
          </div>
          <!-- 快速切页 -->
          <div class="kcFenLei">快速切页 <small>⌘1 / 2 / 3 / 4</small></div>
          <div class="yeMianXuanZe">
            <button
              v-for="(ym, i) in yeMianKuaiJie"
              :key="ym.path"
              class="yeMianKa"
              :class="{ 'xuanZhong': route.path === ym.path }"
              @click="router.push(ym.path); kuaiJieCangZhanKai = false"
            >
              <el-icon><component :is="ym.icon" /></el-icon>
              <span>{{ ym.ming }}</span>
              <kbd>{{ i + 1 }}</kbd>
            </button>
          </div>
        </div>
      </transition>
      <button class="kuaiJieCangPao" :title="'外观 / 页面快速切换'" @click="kuaiJieCangZhanKai = !kuaiJieCangZhanKai">
        <el-icon><Operation /></el-icon>
      </button>
    </div>

    <!-- 创新11：一键演示导览气泡 -->
    <transition name="sy-danru">
      <div v-if="daoLanKai" class="daoLanPiao">
        <div class="dlTou">
          <span><el-icon><Compass /></el-icon> 演示导览</span>
          <button title="关闭导览" @click="daoLanKai = false"><el-icon><Close /></el-icon></button>
        </div>
        <div class="dlJinDu">
          <span
            v-for="(xiang, i) in daoLanNeiRong"
            :key="xiang.biaoti"
            class="dlDian"
            :class="{ 'dangqian': i === daoLanBu, 'yiwancheng': i < daoLanBu }"
          ></span>
          <small>{{ daoLanBu + 1 }} / {{ daoLanNeiRong.length }}</small>
        </div>
        <h4 class="dlBiaoti">{{ daoLanNeiRong[daoLanBu].biaoti }}</h4>
        <p class="dlShuoming">{{ daoLanNeiRong[daoLanBu].shuo }}</p>
        <div class="dlTiShi"><el-icon><Aim /></el-icon> {{ daoLanNeiRong[daoLanBu].an }}</div>
        <div class="dlAnniu">
          <el-button size="small" :disabled="daoLanBu === 0" @click="daoLanShangYiBu">上一步</el-button>
          <el-button size="small" type="primary" @click="daoLanXiaYiBu">
            {{ daoLanBu === daoLanNeiRong.length - 1 ? '完成导览' : '下一步' }}
          </el-button>
        </div>
      </div>
    </transition>

    <!-- 主题切换过场横幅 -->
    <transition name="sy-danru">
      <div v-if="guoChangZhuTi" class="sy-zhuti-guoChang" :key="guoChangZhuTi.id">
        <span class="guoChangSeKuai" :style="{ background: `linear-gradient(135deg, ${guoChangZhuTi.se}, ${guoChangZhuTi.se2})` }">
          <el-icon><Sunny /></el-icon>
        </span>
        <span class="guoChangWen">
          <strong>已切换 · {{ guoChangZhuTi.ming }}</strong>
          <small>{{ guoChangZhuTi.fu }} · 整套界面语言同步更新</small>
        </span>
      </div>
    </transition>
  </el-container>
</template>

<!-- 非 scoped：将三个业务页面融入深色驾驶舱视觉，不改动页面源码 -->
<style>
.neiRongQu .el-card {
  background: linear-gradient(135deg, rgba(var(--sy-beijing-rgb), 0.82), rgba(var(--sy-beijing-rgb), 0.9)) !important;
  border: 1px solid var(--sy-jiashi-biankuang) !important;
  border-radius: 14px !important;
  box-shadow: var(--sy-jiashi-guang), var(--sy-jiashi-neiyin) !important;
  backdrop-filter: blur(14px) saturate(150%);
  color: var(--sy-jiashi-wenzi) !important;
}
.neiRongQu .el-card__header {
  border-bottom: 1px solid var(--sy-jiashi-biankuang) !important;
  padding: 14px 18px;
}
.neiRongQu .el-card__body { padding: 18px; }
.neiRongQu .el-form-item__label,
.neiRongQu .el-table,
.neiRongQu .el-table th.el-table__cell,
.neiRongQu .el-descriptions__label,
.neiRongQu .sy-mokuaibiaoti,
.neiRongQu .biaoti,
.neiRongQu .shu,
.neiRongQu .biaoqian,
.neiRongQu .tishi,
.neiRongQu .xinxiHang,
.neiRongQu .xinxiHang > span:first-child {
  color: var(--sy-jiashi-wenzi-ci) !important;
}
.neiRongQu .el-table {
  --el-table-bg-color: transparent;
  --el-table-tr-bg-color: transparent;
  --el-table-header-bg-color: rgba(var(--sy-zhu-rgb), 0.08);
  --el-table-row-hover-bg-color: rgba(var(--sy-zhu-rgb), 0.12);
  --el-table-border-color: var(--sy-jiashi-biankuang);
  --el-table-text-color: var(--sy-jiashi-wenzi);
  --el-table-header-text-color: var(--sy-jiashi-wenzi);
}
.neiRongQu .el-table::before,
.neiRongQu .el-table__inner-wrapper::before { background-color: var(--sy-jiashi-biankuang) !important; }
.neiRongQu .el-input__wrapper,
.neiRongQu .el-select__wrapper,
.neiRongQu .el-textarea__inner {
  background: rgba(var(--sy-zhu-rgb), 0.06) !important;
  box-shadow: 0 0 0 1px var(--sy-jiashi-biankuang) inset !important;
}
.neiRongQu .el-input__inner,
.neiRongQu .el-textarea__inner { color: var(--sy-jiashi-wenzi) !important; }
.neiRongQu .el-input__inner::placeholder { color: rgba(var(--sy-ci-rgb), 0.5) !important; }
.neiRongQu .el-alert,
.neiRongQu .el-empty,
.neiRongQu .el-timeline-item__tail { --el-text-color-primary: var(--sy-jiashi-wenzi); }
.neiRongQu code,
.neiRongQu .hash {
  background: rgba(var(--sy-zhu-rgb), 0.1) !important;
  color: var(--sy-jiashi-qing) !important;
}
.neiRongQu .el-dialog {
  background: linear-gradient(160deg, rgba(var(--sy-beijing-rgb), 0.98), rgba(var(--sy-beijing-rgb), 0.98)) !important;
  border: 1px solid var(--sy-jiashi-biankuang) !important;
}
.neiRongQu .el-dialog__title,
.neiRongQu .el-message-box__title { color: var(--sy-jiashi-wenzi) !important; }
</style>

<style scoped>
.jiaShiKuangJia { height: 100vh; overflow: hidden; background: transparent; }
.ceBianQu { overflow: hidden; transition: width 0.28s var(--sy-tanxing-quxian); }
.zhuQu { min-width: 0; display: flex; flex-direction: column; }

/* ===== 顶部指挥栏 ===== */
.zhiHuiLan {
  height: 68px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 0 22px;
  background: rgba(var(--sy-beijing-rgb), 0.72);
  backdrop-filter: saturate(180%) blur(18px);
  border-bottom: 1px solid var(--sy-jiashi-biankuang);
}
.zuoCe, .youCe { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
.youCe { gap: 10px; }
.mianBaoXie { display: flex; align-items: center; gap: 8px; font-size: 13px; white-space: nowrap; }
.xiTongMing { color: var(--sy-jiashi-wenzi-ci); }
.fenGeFu { color: rgba(var(--sy-ci-rgb), 0.4); }
.dangqianYe { color: var(--sy-jiashi-wenzi); font-weight: 600; }
.yanshiBiao { margin-left: 4px; padding: 2px 8px; border-radius: 20px; font-size: 10px; font-weight: 600; color: #fff; background: linear-gradient(135deg, var(--sy-jiashi-lan), var(--sy-jiashi-qing)); box-shadow: 0 2px 8px rgba(var(--sy-zhu-rgb), 0.3); white-space: nowrap; }

/* 搜索区 */
.zhongJian { position: relative; width: min(360px, 30vw); flex-shrink: 1; }
.souSuoQu :deep(.el-input__wrapper) {
  background: rgba(var(--sy-zhu-rgb), 0.07);
  border: 1px solid var(--sy-jiashi-biankuang);
  box-shadow: none !important;
  border-radius: 9px;
}
.souSuoQu :deep(.el-input__inner) { color: var(--sy-jiashi-wenzi); font-size: 12px; }
.souSuoQu :deep(.el-input__inner::placeholder) { color: rgba(var(--sy-ci-rgb), 0.55); }
.souSuoJieguoKuang {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 30;
  padding: 14px;
  color: var(--sy-jiashi-wenzi);
}
.souSuoZhuangTai { font-size: 12px; color: var(--sy-jiashi-wenzi-ci); text-align: center; padding: 6px 0 10px; }
.jieguoTou { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.jieguoBiaoti { font-size: 13px; font-weight: 600; }
.jieguoHang { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; color: var(--sy-jiashi-wenzi-ci); padding: 4px 0; }
.jieguoHang code { color: var(--sy-jiashi-qing); font-size: 11px; }
.chakanAnniu { width: 100%; margin-top: 10px; }

/* 角色 / 通知 / 命令 / 时钟 */
.jueseAnniu, .tongzhiAnniu, .minglingAnniu {
  height: 32px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--sy-jiashi-biankuang);
  background: rgba(var(--sy-zhu-rgb), 0.07);
  color: var(--sy-jiashi-wenzi);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.jueseAnniu:hover, .tongzhiAnniu:hover, .minglingAnniu:hover {
  background: rgba(var(--sy-zhu-rgb), 0.18);
  border-color: var(--sy-jiashi-biankuang-liang);
}
.jueseDian { width: 7px; height: 7px; border-radius: 50%; background: var(--sy-jiashi-qing); box-shadow: 0 0 8px var(--sy-jiashi-qing); }
.jueseXuanXiang { display: flex; flex-direction: column; gap: 2px; }
.jueseXuanXiang strong { font-size: 12px; color: var(--sy-zhuzi); }
.jueseXuanXiang small { font-size: 10px; color: var(--sy-cizi); }
.tongzhiAnniu { position: relative; padding: 0 9px; }
.tongzhiJiao {
  position: absolute;
  top: -6px;
  right: -6px;
  min-width: 16px;
  height: 16px;
  border-radius: 8px;
  background: var(--sy-jiashi-hong);
  color: #fff;
  font-size: 10px;
  line-height: 16px;
  text-align: center;
  padding: 0 3px;
}
.minglingAnniu kbd, .minglingDi kbd {
  font-family: inherit;
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  border: 1px solid var(--sy-jiashi-biankuang);
  color: var(--sy-jiashi-wenzi-ci);
  background: rgba(255,255,255, 0.04);
}
.shiZhong { font-size: 12px; color: var(--sy-jiashi-wenzi-ci); white-space: nowrap; }

.tongzhiMianban { color: var(--sy-jiashi-wenzi); }
.tongzhiBiaoti { font-size: 13px; font-weight: 600; padding-bottom: 8px; border-bottom: 1px solid var(--sy-jiashi-biankuang); margin-bottom: 8px; }
.tongzhiKong { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--sy-jiashi-qing); padding: 12px 0; }
.tongzhiXiang { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px dashed var(--sy-jiashi-biankuang); }
.tongzhiWenBen { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.tongzhiWenBen strong { font-size: 12px; }
.tongzhiWenBen small { font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.jinggaoSe { color: var(--sy-jiashi-hong); }

/* ===== 创新9：事中风险预警 ===== */
.fengxianJiao { float: right; font-size: 10px; font-weight: 500; padding: 1px 7px; border-radius: 10px; color: #fff; background: var(--sy-jiashi-hong); }
.fengxianXiaoJiao { position: absolute; top: 2px; right: 2px; min-width: 14px; height: 14px; padding: 0 3px; border-radius: 7px; background: var(--sy-jiashi-hong); color: #fff; font-size: 9px; font-weight: 700; line-height: 14px; text-align: center; }
.fengxianXiang { align-items: flex-start; padding: 10px 0; }
.fengxianXiang .tongzhiWenBen { gap: 3px; }
.dengjiBiao { display: inline-block; padding: 1px 5px; border-radius: 4px; color: #fff; font-size: 9px; font-weight: 600; margin-right: 5px; vertical-align: 1px; }
.fengxianYuan { line-height: 1.5 !important; color: var(--sy-jiashi-wenzi) !important; }
.fengxianShijian { opacity: 0.6; }

/* 风险实验室弹层 */
.fengxianShiyanShi { color: var(--sy-jiashi-wenzi); }
.shiyanTou { display: flex; flex-direction: column; gap: 2px; padding-bottom: 8px; border-bottom: 1px solid var(--sy-jiashi-biankuang); margin-bottom: 10px; }
.shiyanTou strong { font-size: 13px; }
.shiyanTou small { font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.shiyanZhuangTai { display: flex; align-items: center; gap: 6px; padding: 7px 9px; margin-bottom: 9px; border-radius: 7px; background: rgba(var(--sy-hong-rgb), 0.1); color: var(--sy-jiashi-hong); font-size: 11px; }
.shiyanAnniuZu { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.shiyanAnniu { padding: 8px; border: 1px solid var(--sy-jiashi-biankuang); border-radius: 8px; background: rgba(var(--sy-zhu-rgb), 0.05); color: var(--sy-jiashi-wenzi); font-size: 11px; cursor: pointer; transition: 0.2s; }
.shiyanAnniu:hover { border-color: var(--sy-jiashi-hong); background: rgba(var(--sy-hong-rgb), 0.1); color: var(--sy-jiashi-hong); }
.shiyanAnniu.quan { grid-column: 1 / -1; background: linear-gradient(135deg, rgba(var(--sy-hong-rgb), 0.15), rgba(var(--sy-huang-rgb), 0.15)); font-weight: 600; }
.shiyanHuifu { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; margin-top: 9px; padding: 8px; border: 1px solid var(--sy-jiashi-qing); border-radius: 8px; background: rgba(var(--sy-qing-rgb), 0.1); color: var(--sy-jiashi-qing); font-size: 11px; cursor: pointer; }
.shiyanHuifu:hover { background: rgba(var(--sy-qing-rgb), 0.2); }
.shiyanShuo { margin-top: 8px; font-size: 9px; color: var(--sy-jiashi-wenzi-ci); line-height: 1.5; }

/* 驾驶舱顶部风险横幅 */
.fengxianHengfu { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 14px; padding: 10px 14px; border: 1px solid rgba(var(--sy-hong-rgb), 0.45); border-left: 4px solid var(--sy-jiashi-hong); border-radius: 10px; background: linear-gradient(100deg, rgba(var(--sy-hong-rgb), 0.13), rgba(var(--sy-huang-rgb), 0.07)); box-shadow: 0 4px 18px rgba(var(--sy-hong-rgb), 0.12); }
.hengfuZuo { display: flex; align-items: center; gap: 10px; min-width: 0; }
.hengfuTu { font-size: 20px; color: var(--sy-jiashi-hong); flex-shrink: 0; }
.hengfuWen { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.hengfuWen strong { font-size: 13px; color: var(--sy-jiashi-hong); }
.hengfuWen span { font-size: 11px; color: var(--sy-jiashi-wenzi-ci); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hengfuYou { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.hengfuPian { padding: 2px 8px; border-radius: 10px; color: #fff; font-size: 10px; font-weight: 600; }
.hengfuPian.gaowei { background: #ff5f6d; }
.hengfuPian.zhongwei { background: #ffc857; }
.hengfuPian.diwei { background: #3ea0ff; }
.hengfuAnniu { padding: 5px 10px; border: 1px solid var(--sy-jiashi-qing); border-radius: 7px; background: rgba(var(--sy-qing-rgb), 0.1); color: var(--sy-jiashi-qing); font-size: 11px; cursor: pointer; white-space: nowrap; }
.hengfuAnniu:hover { background: rgba(var(--sy-qing-rgb), 0.2); }

/* ===== 链状态条 ===== */
.lianZhuangTaiTiao {
  height: 44px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 24px;
  background: linear-gradient(90deg, rgba(var(--sy-beijing-rgb), 0.9), rgba(var(--sy-beijing-rgb), 0.7));
  border-bottom: 1px solid var(--sy-jiashi-biankuang);
}
.zuoBiaoqian { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--sy-jiashi-wenzi); white-space: nowrap; }
.zuoBiaoqian .el-icon { color: var(--sy-jiashi-qing); font-size: 14px; }
.fenGeXian { width: 1px; height: 12px; background: var(--sy-jiashi-biankuang); margin: 0 2px; }
.biaoqianWen { color: var(--sy-jiashi-wenzi-ci); }
.biaoqianWen b { color: var(--sy-jiashi-wenzi); font-weight: 600; }
.jiedianMaiChong { display: flex; align-items: center; gap: 8px; flex: 1; }
.jiedianDanYuan {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--sy-jiashi-biankuang);
  background: rgba(var(--sy-qing-rgb), 0.06);
  font-size: 10px;
  color: var(--sy-jiashi-wenzi-ci);
  transition: all 0.2s ease;
}
.jiedianDanYuan.buJianKang { background: rgba(var(--sy-hong-rgb), 0.08); border-color: rgba(var(--sy-hong-rgb), 0.3); }
.danYuanMing { color: var(--sy-jiashi-wenzi); }
.danYuanKuai { color: var(--sy-jiashi-qing); }
.yizhiBiaoqian { flex-shrink: 0; }

/* ===== 内容区 ===== */
.neiRongQu {
  flex: 1;
  min-height: 0;
  padding: 20px 24px 26px;
  overflow-y: auto;
  position: relative;
}

/* ===== 命令面板 ===== */
.minglingTou { padding: 0; }
.minglingTou :deep(.el-input__wrapper) {
  background: transparent;
  box-shadow: none !important;
  border-radius: 0;
  height: 58px;
}
.minglingTou :deep(.el-input__inner) { font-size: 15px; color: var(--sy-jiashi-wenzi); }
.minglingLieBiao { max-height: 340px; overflow-y: auto; padding: 8px; }
.minglingWenBen { display: flex; flex-direction: column; gap: 2px; flex: 1; }
.minglingWenBen strong { font-size: 13px; }
.minglingWenBen small { font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.minglingKong { text-align: center; padding: 24px; font-size: 12px; color: var(--sy-jiashi-wenzi-ci); }
.minglingDi {
  display: flex;
  gap: 16px;
  padding: 10px 18px;
  border-top: 1px solid var(--sy-jiashi-biankuang);
  font-size: 10px;
  color: var(--sy-jiashi-wenzi-ci);
}

/* ===== 创新：搜索历史 ===== */
.lishiTou {
  display: flex; align-items: center; justify-content: space-between;
  padding-bottom: 8px; margin-bottom: 6px;
  border-bottom: 1px solid var(--sy-jiashi-biankuang);
  font-size: 11px; color: var(--sy-jiashi-wenzi-ci);
}
.lishiTou span { display: flex; align-items: center; gap: 5px; }
.lishiTou button {
  display: flex; align-items: center; gap: 3px;
  border: none; background: transparent; cursor: pointer;
  color: var(--sy-jiashi-wenzi-ci); font-size: 10px;
}
.lishiTou button:hover { color: var(--sy-jiashi-hong); }
.lishiXiang {
  display: flex; align-items: center; gap: 8px;
  padding: 7px 6px; border-radius: 7px; cursor: pointer;
  font-size: 11px; color: var(--sy-jiashi-wenzi-ci);
  transition: background 0.18s ease;
}
.lishiXiang:hover { background: rgba(var(--sy-zhu-rgb), 0.12); }
.lishiXiang code { color: var(--sy-jiashi-qing); }

/* ===== 创新：健康度评分环 ===== */
.jiankangHuan {
  position: relative; width: 40px; height: 40px; flex-shrink: 0; cursor: pointer;
}
.huanSvg { width: 100%; height: 100%; transform: rotate(-90deg); }
.huanDi { fill: none; stroke: rgba(var(--sy-ci-rgb), 0.15); stroke-width: 5; }
.huanXian {
  fill: none; stroke-width: 5; stroke-linecap: round;
  transition: stroke-dashoffset 0.7s var(--sy-tanxing-quxian), stroke 0.3s ease;
}
.huanFen {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 700;
}
.jiankangXiangQing { color: var(--sy-jiashi-wenzi); }
.xiangQingTou { font-size: 13px; font-weight: 600; margin-bottom: 8px; }
.xiangQingFen { font-size: 30px; font-weight: 700; line-height: 1; }
.xiangQingFen small { font-size: 13px; color: var(--sy-jiashi-wenzi-ci); font-weight: 400; }
.xiangQingJi { font-size: 11px; color: var(--sy-jiashi-wenzi-ci); margin: 4px 0 12px; }
.xiangQingTiao { margin-bottom: 9px; }
.xiangQingTiao span { display: block; font-size: 10px; color: var(--sy-jiashi-wenzi-ci); margin-bottom: 3px; }
.xiangQingTiao :deep(.el-progress-bar__outer) { background: rgba(var(--sy-ci-rgb), 0.15); }

/* ===== 创新：工具按钮 ===== */
.gongjuAnniu {
  width: 32px; height: 32px; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 8px;
  border: 1px solid var(--sy-jiashi-biankuang);
  background: rgba(var(--sy-zhu-rgb), 0.07);
  color: var(--sy-jiashi-wenzi-ci);
  font-size: 15px; cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}
.gongjuAnniu:hover { color: #fff; background: rgba(var(--sy-zhu-rgb), 0.2); border-color: var(--sy-jiashi-biankuang-liang); }

/* ===== 创新：活动流抽屉 ===== */
.huodongTou {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; margin-bottom: 14px;
  border-radius: 10px;
  background: rgba(var(--sy-zhu-rgb), 0.08);
  border: 1px solid var(--sy-jiashi-biankuang);
  font-size: 11px; color: var(--sy-jiashi-qing);
}
.huodongShijianzhou { position: relative; padding-left: 6px; }
.huodongXiang {
  position: relative; display: flex; gap: 12px;
  padding: 0 0 18px 0;
}
.huodongXiang::before {
  content: ''; position: absolute; left: 5px; top: 14px; bottom: 0;
  width: 1px; background: var(--sy-jiashi-biankuang);
}
.huodongXiang:last-child::before { display: none; }
.huodongDian {
  position: relative; z-index: 1; width: 11px; height: 11px; flex-shrink: 0; margin-top: 3px;
  border-radius: 50%; background: var(--sy-jiashi-lan); border: 2px solid var(--sy-jiashi-beijing);
}
.huodongDian.shouGe { background: var(--sy-jiashi-qing); box-shadow: 0 0 0 4px rgba(var(--sy-qing-rgb), 0.18); }
.huodongNeirong { flex: 1; min-width: 0; }
.huodongBiaoTi { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--sy-jiashi-wenzi); }
.kuaiHao { color: var(--sy-jiashi-qing); font-weight: 600; }
.huodongXinxi { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 5px; font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.huodongXinxi span { display: flex; align-items: center; gap: 3px; }
.huodongMa { margin-top: 4px; font-size: 10px; color: var(--sy-jiashi-lan); }
.huodongKong { text-align: center; padding: 30px; font-size: 12px; color: var(--sy-jiashi-wenzi-ci); }
.huodongChouti :deep(.el-drawer) {
  background: linear-gradient(160deg, rgba(var(--sy-beijing-rgb), 0.98), rgba(var(--sy-beijing-rgb), 0.98)) !important;
  border-left: 1px solid var(--sy-jiashi-biankuang);
}
.huodongChouti :deep(.el-drawer__title),
.huodongChouti :deep(.el-drawer__body) { color: var(--sy-jiashi-wenzi); }

/* ===== 创新：帮助面板 ===== */
.bangZhuMianban { background: linear-gradient(160deg, rgba(var(--sy-beijing-rgb), 0.98), rgba(var(--sy-beijing-rgb), 0.98)) !important; border: 1px solid var(--sy-jiashi-biankuang) !important; }
.bangZhuLieBiao { display: flex; flex-direction: column; gap: 2px; }
.bangZhuXiang {
  display: flex; align-items: center; justify-content: space-between;
  padding: 9px 10px; border-radius: 8px;
  font-size: 12px; color: var(--sy-jiashi-wenzi-ci);
}
.bangZhuXiang:nth-child(odd) { background: rgba(var(--sy-zhu-rgb), 0.05); }
.bangZhuXiang kbd {
  font-family: inherit; font-size: 10px; padding: 3px 8px;
  border-radius: 5px; border: 1px solid var(--sy-jiashi-biankuang);
  color: var(--sy-jiashi-qing); background: rgba(var(--sy-zhu-rgb), 0.1);
}
.bangZhuDi { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--sy-jiashi-biankuang); font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.bangZhuMianban :deep(.el-dialog__title) { color: var(--sy-jiashi-wenzi); }

/* ===== 创新：全屏专注模式 ===== */
.quanPingZhuanZhu .ceBianQu { display: none; }
.quanPingZhuanZhu .neiRongQu { padding: 24px 40px 30px; }

/* ===== 创新：搜索结果快捷入口 ===== */
.jieguoKuaiJie { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 4px; }
.kuaiJieAn {
  display: inline-flex; align-items: center; gap: 3px;
  padding: 4px 8px; border: 1px solid var(--sy-jiashi-biankuang);
  border-radius: 6px; background: rgba(var(--sy-zhu-rgb), 0.08);
  color: var(--sy-jiashi-qing); font-size: 10px; cursor: pointer; transition: 0.2s;
}
.kuaiJieAn:hover { background: rgba(var(--sy-zhu-rgb), 0.2); border-color: var(--sy-jiashi-biankuang-liang); }
.chuangxinChouti { background: linear-gradient(160deg, rgba(var(--sy-beijing-rgb), 0.98), rgba(var(--sy-beijing-rgb), 0.98)) !important; border-left: 1px solid var(--sy-jiashi-biankuang) !important; }
.chuangxinChouti :deep(.el-drawer__title) { color: var(--sy-jiashi-wenzi); }
.qukuaiLiuLanQi { background: linear-gradient(160deg, rgba(var(--sy-beijing-rgb), 0.98), rgba(var(--sy-beijing-rgb), 0.98)) !important; border: 1px solid var(--sy-jiashi-biankuang) !important; }
.qukuaiLiuLanQi :deep(.el-dialog__title) { color: var(--sy-jiashi-wenzi); }

/* ===== 创新9：悬浮快捷切换舱 ===== */
.kuaiJieCang { position: fixed; right: 22px; bottom: 24px; z-index: 2000; display: flex; flex-direction: column; align-items: flex-end; gap: 12px; }
.kuaiJieCangPao {
  width: 50px; height: 50px; border-radius: 16px; border: 1px solid var(--sy-jiashi-biankuang-liang);
  background: linear-gradient(135deg, var(--sy-jiashi-lan), var(--sy-jiashi-qing));
  color: #fff; font-size: 22px; cursor: pointer;
  box-shadow: 0 10px 30px rgba(var(--sy-zhu-rgb), 0.4);
  display: flex; align-items: center; justify-content: center;
  transition: transform 0.25s var(--sy-tanxing-quxian), box-shadow 0.25s;
}
.kuaiJieCangPao:hover { transform: translateY(-4px) rotate(8deg); box-shadow: 0 14px 38px rgba(var(--sy-zhu-rgb), 0.55); }
.kuaiJieCang.zhanKai .kuaiJieCangPao { transform: rotate(45deg); }
.kuaiJieCangMianban { width: 320px; padding: 16px; }
.kcBiaoTou { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.kcBiaoTou > span { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; color: var(--sy-jiashi-wenzi); }
.kcBiaoTou button { border: none; background: transparent; color: var(--sy-jiashi-wenzi-ci); font-size: 15px; cursor: pointer; padding: 2px 6px; border-radius: 6px; }
.kcBiaoTou button:hover { background: rgba(var(--sy-zhu-rgb), 0.12); color: var(--sy-jiashi-wenzi); }
.kcFenLei { display: flex; align-items: baseline; justify-content: space-between; margin: 12px 0 8px; font-size: 11px; font-weight: 600; color: var(--sy-jiashi-wenzi); }
.kcFenLei small { font-size: 9px; font-weight: 400; color: var(--sy-jiashi-wenzi-ci); }
.zhuTiXuanZe { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.zhuTiKa {
  display: flex; align-items: center; gap: 9px; padding: 8px;
  border: 1px solid var(--sy-jiashi-biankuang); border-radius: 11px;
  background: rgba(var(--sy-zhu-rgb), 0.04); cursor: pointer; text-align: left; transition: 0.2s;
}
.zhuTiKa:hover { border-color: var(--sy-jiashi-biankuang-liang); transform: translateY(-2px); }
.zhuTiKa.xuanZhong { border-color: var(--sy-jiashi-lan); background: rgba(var(--sy-zhu-rgb), 0.12); box-shadow: 0 0 0 1px var(--sy-jiashi-lan) inset; }
/* 迷你界面预览 */
.zhuTiYuLan {
  position: relative; width: 48px; height: 36px; flex-shrink: 0;
  border-radius: 7px; overflow: hidden;
  border: 1px solid var(--sy-jiashi-biankuang);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
.ylDing { position: absolute; top: 0; left: 0; right: 0; height: 6px; }
.ylCe { position: absolute; top: 6px; left: 0; bottom: 0; width: 10px; }
.ylNei { position: absolute; top: 8px; left: 13px; right: 4px; bottom: 4px; display: flex; flex-direction: column; gap: 3px; }
.ylPian { flex: 1; border-radius: 2px; border-top: 2px solid transparent; border-left: 2px solid transparent; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12); }
.ylAnniu { height: 4px; width: 17px; border-radius: 2px; align-self: flex-start; }
.ylGou { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 17px; background: rgba(0, 0, 0, 0.32); }
.zhuTiWen { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.zhuTiWen strong { font-size: 11px; color: var(--sy-jiashi-wenzi); white-space: nowrap; }
.zhuTiWen small { font-size: 8px; color: var(--sy-jiashi-wenzi-ci); white-space: nowrap; }
.yeMianXuanZe { display: flex; flex-direction: column; gap: 6px; }
.yeMianKa {
  display: flex; align-items: center; gap: 8px; padding: 9px 10px;
  border: 1px solid var(--sy-jiashi-biankuang); border-radius: 9px;
  background: rgba(var(--sy-zhu-rgb), 0.03); cursor: pointer; transition: 0.2s;
  font-size: 12px; color: var(--sy-jiashi-wenzi-ci);
}
.yeMianKa:hover { background: rgba(var(--sy-zhu-rgb), 0.1); }
.yeMianKa.xuanZhong { color: var(--sy-jiashi-lan); border-color: var(--sy-jiashi-lan); background: rgba(var(--sy-zhu-rgb), 0.12); font-weight: 600; }
.yeMianKa > span { flex: 1; text-align: left; }
.yeMianKa kbd { font-family: inherit; font-size: 9px; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--sy-jiashi-biankuang); color: var(--sy-jiashi-wenzi-ci); }

/* ===== 创新11：一键演示导览气泡 ===== */
.gongjuAnniu.daoLanZhong {
  color: #ffffff;
  background: var(--sy-jiashi-lan);
  border-color: var(--sy-jiashi-lan);
  box-shadow: 0 0 0 3px rgba(var(--sy-zhu-rgb), 0.16);
}
.daoLanPiao {
  position: fixed; right: 22px; top: 190px; z-index: 2100;
  width: 330px; padding: 16px;
  border-radius: 14px;
  background: var(--sy-changjing-kapian);
  border: 1px solid var(--sy-jiashi-biankuang-liang);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.22);
  backdrop-filter: blur(18px) saturate(150%);
  color: var(--sy-jiashi-wenzi);
}
.dlTou { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.dlTou > span { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: var(--sy-jiashi-lan); }
.dlTou button { border: none; background: transparent; color: var(--sy-jiashi-wenzi-ci); font-size: 15px; cursor: pointer; padding: 2px 6px; border-radius: 6px; }
.dlTou button:hover { background: rgba(var(--sy-zhu-rgb), 0.12); color: var(--sy-jiashi-wenzi); }
.dlJinDu { display: flex; align-items: center; gap: 6px; margin-bottom: 12px; }
.dlDian { width: 22px; height: 4px; border-radius: 2px; background: rgba(var(--sy-ci-rgb), 0.25); transition: 0.3s; }
.dlDian.yiwancheng { background: var(--sy-jiashi-qing); }
.dlDian.dangqian { background: var(--sy-jiashi-lan); box-shadow: 0 0 8px rgba(var(--sy-zhu-rgb), 0.4); }
.dlJinDu small { margin-left: auto; font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.dlBiaoti { margin: 0 0 8px; font-size: 15px; font-weight: 700; color: var(--sy-jiashi-wenzi); }
.dlShuoming { margin: 0; font-size: 12px; line-height: 1.7; color: var(--sy-jiashi-wenzi-ci); }
.dlTiShi {
  display: flex; align-items: flex-start; gap: 6px;
  margin-top: 12px; padding: 9px 10px; border-radius: 8px;
  background: rgba(var(--sy-zhu-rgb), 0.09);
  border: 1px solid var(--sy-jiashi-biankuang);
  font-size: 11px; line-height: 1.6; color: var(--sy-jiashi-qing);
}
.dlTiShi .el-icon { margin-top: 2px; flex-shrink: 0; }
.dlAnniu { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
</style>
