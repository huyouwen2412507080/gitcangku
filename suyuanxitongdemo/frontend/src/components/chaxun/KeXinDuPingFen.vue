<script setup>
/**
 * 溯源可信度雷达评分 —— 把一个商品的全链数据量化为 5 个可信度维度，
 * 用 SVG 雷达图直观呈现"这瓶货到底可不可信"，并给出评级与短板提示。
 *
 * 五个维度（均来自真实链上数据，无编造）：
 *  1. 记录完整度：流转记录数是否覆盖出厂/保税/海关三段
 *  2. 签名验真率：qianmingYouxiao / 有签名记录
 *  3. 环节连续性：每条记录 qukuaiHash 是否与下一条 qianYikuaiHash 衔接
 *  4. 链有效性：lianZhuangtai.lianYouxiao
 *  5. 单证齐备度：danzhengHash 非空的记录占比
 */
import { computed } from 'vue';

const props = defineProps({
  jieguo: { type: Object, default: null },
});

const zhouqi = computed(() => props.jieguo?.shijianzhou || []);
const lianZhuangtai = computed(() => props.jieguo?.lianZhuangtai || {});

// ---- 五维度计算 ----
const weidu = computed(() => {
  const z = zhouqi.value;
  const changJing = new Set(z.map((x) => x.huanjie));
  // 1. 记录完整度：覆盖 3 个关键环节比例 + 记录数量加成
  const guanJian = ['chuchang_beian', 'baoshui_ruku', 'haiguan_fangxing'];
  const fuGai = guanJian.filter((h) => changJing.has(h)).length / guanJian.length;
  const jiLuFen = Math.min(1, z.length / 3);
  const wanZhengDu = Math.round((fuGai * 0.7 + jiLuFen * 0.3) * 100);

  // 2. 签名验真率
  const youQianming = z.filter((x) => x.youQianming);
  const qianmingYanZhen = youQianming.length
    ? Math.round((youQianming.filter((x) => x.qianmingYouxiao).length / youQianming.length) * 100)
    : 0;

  // 3. 环节连续性：相邻记录 hash 衔接
  let lianXuZhengchang = 0;
  for (let i = 0; i < z.length - 1; i++) {
    if (String(z[i].qukuaiHash) === String(z[i + 1].qianYikuaiHash)) lianXuZhengchang++;
  }
  const huanJieLianXu = z.length <= 1 ? (z.length === 1 ? 100 : 0) : Math.round((lianXuZhengchang / (z.length - 1)) * 100);

  // 4. 链有效性
  const lianYouXiao = lianZhuangtai.value.lianYouxiao ? 100 : 0;

  // 5. 单证齐备度
  const youDanZheng = z.filter((x) => x.danzhengHash);
  const danZhengQiBei = z.length ? Math.round((youDanZheng.length / z.length) * 100) : 0;

  return [
    { ming: '记录完整度', fen: wanZhengDu, se: '#3ea0ff', shuo: `覆盖 ${fuGai * 3}/3 个关键环节，共 ${z.length} 条流转` },
    { ming: '签名验真率', fen: qianmingYanZhen, se: '#31e0c8', shuo: `${youQianming.filter((x) => x.qianmingYouxiao).length}/${youQianming.length} 条 Ed25519 签名验真通过` },
    { ming: '环节连续性', fen: huanJieLianXu, se: '#a06bff', shuo: `${lianXuZhengchang}/${Math.max(0, z.length - 1)} 处区块哈希前后衔接正确` },
    { ming: '链有效性', fen: lianYouXiao, se: '#ffc857', shuo: lianZhuangtai.value.jiaoyanYuanyin || '链校验状态未获取' },
    { ming: '单证齐备度', fen: danZhengQiBei, se: '#ff8f5f', shuo: `${youDanZheng.length}/${z.length} 条记录附带链下单证指纹` },
  ];
});

// ---- 综合分（加权）----
const quanZhong = [0.25, 0.3, 0.2, 0.15, 0.1];
const zongFen = computed(() => Math.round(weidu.value.reduce((s, w, i) => s + w.fen * quanZhong[i], 0)));
const pingJi = computed(() => {
  if (zongFen.value >= 90) return { wen: '高度可信', se: '#31e0c8', fu: '全链完整、签名有效，可作为验真凭证' };
  if (zongFen.value >= 75) return { wen: '可信', se: '#3ea0ff', fu: '链上证据充分，存在少量可完善项' };
  if (zongFen.value >= 55) return { wen: '基本可信', se: '#ffc857', fu: '部分环节证据不足，建议补充单证' };
  return { wen: '存疑', se: '#ff5f6d', fu: '链上证据缺失或异常，需人工复核' };
});
const duanBan = computed(() => [...weidu.value].sort((a, b) => a.fen - b.fen).slice(0, 2).filter((x) => x.fen < 80));

// ---- SVG 雷达几何 ----
const zhongXin = 110;
const banJing = 82;
const JIAO = -Math.PI / 2;
function dianWei(i, biLi) {
  const jiao = JIAO + (i * 2 * Math.PI) / 5;
  return [zhongXin + Math.cos(jiao) * banJing * biLi, zhongXin + Math.sin(jiao) * banJing * biLi];
}
function duoBianXing(biLiArr) {
  return biLiArr.map((b, i) => dianWei(i, b).join(',')).join(' ');
}
constwangGe = [0.25, 0.5, 0.75, 1];
const shuJuDian = computed(() => weidu.value.map((w, i) => dianWei(i, w.fen / 100)));
const shuJuQuYu = computed(() => duoBianXing(weidu.value.map((w) => w.fen / 100)));
// 环形进度（综合分）
const huanZhou = 2 * Math.PI * 30;
const huanPianYi = computed(() => huanZhou * (1 - zongFen.value / 100));
</script>

<template>
  <div v-if="jieguo" class="keXinDuPingFen sy-jiashi-kapian">
    <div class="pingFenBiaoTou">
      <div>
        <span class="pfTitle">溯源可信度评估</span>
        <span class="pfSub">{{ jieguo.suyuanMa }} · 基于链上真实数据多维度量化</span>
      </div>
      <div class="zongFenHuan">
        <svg viewBox="0 0 70 70" class="zongFenSvg">
          <circle cx="35" cy="35" r="30" class="zongDi" />
          <circle cx="35" cy="35" r="30" class="zongXian" :stroke="pingJi.se"
            :stroke-dasharray="huanZhou" :stroke-dashoffset="huanPianYi" />
        </svg>
        <span class="zongFenShu" :style="{ color: pingJi.se }">{{ zongFen }}</span>
      </div>
    </div>

    <div class="pingFenNei">
      <div class="leiDaQu">
        <svg viewBox="0 0 220 220" class="leiDaSvg">
          <!-- 背景网格 -->
          <polygon v-for="b in wangGe" :key="b" :points="duoBianXing([b,b,b,b,b])" class="leiDaWang" />
          <line v-for="i in 5" :key="'l'+i" :x1="zhongXin" :y1="zhongXin"
            :x2="dianWei(i-1, 1)[0]" :y2="dianWei(i-1, 1)[1]" class="leiDaZhou" />
          <!-- 数据区域 -->
          <polygon :points="shuJuQuYu" class="leiDaShuJu" :style="{ fill: pingJi.se + '44', stroke: pingJi.se }" />
          <circle v-for="(p, i) in shuJuDian" :key="'p'+i" :cx="p[0]" :cy="p[1]" r="4"
            :fill="weidu[i].se" class="leiDaDian" />
          <!-- 维度标签 -->
          <text v-for="(w, i) in weidu" :key="'t'+i" :x="dianWei(i, 1.28)[0]" :y="dianWei(i, 1.28)[1]"
            class="leiDaBiaoQian" :text-anchor="i === 0 || i === 2 ? 'middle' : (i < 2 ? 'start' : 'end')">
            {{ w.ming }}
          </text>
        </svg>
      </div>

      <div class="weiDuQu">
        <div v-for="(w, i) in weidu" :key="w.ming" class="weiDuXiang" @mouseenter="$event.currentTarget.classList.add('xuan')" @mouseleave="$event.currentTarget.classList.remove('xuan')">
          <div class="weiDuTou">
            <span class="weiDuMing"><i :style="{ background: w.se }"></i>{{ w.ming }}</span>
            <span class="weiDuFen" :style="{ color: w.se }">{{ w.fen }}</span>
          </div>
          <el-progress :percentage="w.fen" :stroke-width="5" :show-text="false" :color="w.se" />
          <div class="weiDuShuo">{{ w.shuo }}</div>
        </div>
      </div>
    </div>

    <div class="pingJieLan" :style="{ borderColor: pingJi.se + '55', background: pingJi.se + '12' }">
      <el-icon :size="18" :style="{ color: pingJi.se }"><component :is="zongFen >= 75 ? 'CircleCheck' : 'WarningFilled'" /></el-icon>
      <div>
        <strong :style="{ color: pingJi.se }">{{ pingJi.wen }}</strong>
        <span>{{ pingJi.fu }}</span>
        <span v-if="duanBan.length" class="duanBanTi">待提升：{{ duanBan.map((x) => x.ming).join('、') }}</span>
      </div>
    </div>
  </div>
  <div v-else class="keXinDuKong sy-jiashi-kapian">
    <el-icon><DataLine /></el-icon>
    <span>请先查询一个溯源码，即可生成可信度雷达评分</span>
  </div>
</template>

<style scoped>
.keXinDuPingFen { padding: 18px 20px; }
.pingFenBiaoTou { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.pfTitle { display: block; font-size: 15px; font-weight: 700; color: var(--sy-jiashi-wenzi); }
.pfSub { display: block; margin-top: 3px; font-size: 11px; color: var(--sy-jiashi-wenzi-ci); }
.zongFenHuan { position: relative; width: 70px; height: 70px; }
.zongFenSvg { width: 70px; height: 70px; transform: rotate(-90deg); }
.zongDi { fill: none; stroke: rgba(var(--sy-zhu-rgb),0.12); stroke-width: 5; }
.zongXian { fill: none; stroke-width: 5; stroke-linecap: round; transition: stroke-dashoffset 0.8s ease; }
.zongFenShu { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 800; font-variant-numeric: tabular-nums; }
.pingFenNei { display: grid; grid-template-columns: 240px 1fr; gap: 16px; align-items: center; }
.leiDaQu { display: flex; justify-content: center; }
.leiDaSvg { width: 100%; max-width: 230px; }
.leiDaWang { fill: none; stroke: rgba(var(--sy-zhu-rgb),0.14); stroke-width: 1; }
.leiDaZhou { stroke: rgba(var(--sy-zhu-rgb),0.1); stroke-width: 1; }
.leiDaShuJu { stroke-width: 2; transition: 0.5s; }
.leiDaDian { stroke: #071022; stroke-width: 1.5; }
.leiDaBiaoQian { fill: var(--sy-jiashi-wenzi-ci); font-size: 10px; }
.weiDuQu { display: flex; flex-direction: column; gap: 10px; }
.weiDuXiang { padding: 8px 10px; border-radius: 8px; transition: 0.2s; }
.weiDuXiang.xuan { background: rgba(var(--sy-zhu-rgb),0.08); }
.weiDuTou { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
.weiDuMing { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--sy-jiashi-wenzi); }
.weiDuMing i { width: 8px; height: 8px; border-radius: 2px; }
.weiDuFen { font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; }
.weiDuShuo { margin-top: 4px; font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.pingJieLan { display: flex; align-items: center; gap: 10px; margin-top: 14px; padding: 10px 14px; border: 1px solid; border-radius: 10px; }
.pingJieLan > div { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; }
.pingJieLan strong { font-size: 13px; }
.pingJieLan span { color: var(--sy-jiashi-wenzi-ci); }
.duanBanTi { padding: 2px 8px; border-radius: 10px; background: rgba(var(--sy-huang-rgb),0.12); color: var(--sy-jiashi-huang) !important; }
.keXinDuKong { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 40px; color: var(--sy-jiashi-wenzi-ci); font-size: 13px; }
@media (max-width: 900px) { .pingFenNei { grid-template-columns: 1fr; } }
</style>
