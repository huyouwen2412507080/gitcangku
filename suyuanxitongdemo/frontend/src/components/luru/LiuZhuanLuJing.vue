<script setup>
/**
 * 供应链流转旅程图 —— 把一件跨境商品从"海外工厂 → 自贸港保税仓 → 海关放行"
 * 的全链路画成一条可视化旅程，已上链环节点亮、签名验真打钩，直观看到货走到哪一步。
 */
import { computed } from 'vue';
import { ArrowRight } from '@element-plus/icons-vue';
import { syDuanHaxi, syGeshihuaShijian } from '../gongju/syGeshihua.js';

const props = defineProps({
  jieguo: { type: Object, default: null },
});

// 标准三段旅程模板；实际环节从链上数据映射
const JIE_DUAN_MO_BAN = [
  { huanjie: 'chuchang_beian', ming: '海外出厂', fu: '供应商备案', icon: '🏭', se: '#3ea0ff' },
  { huanjie: 'baoshui_ruku', ming: '保税入库', fu: '自贸港仓储', icon: '🏬', se: '#a06bff' },
  { huanjie: 'haiguan_fangxing', ming: '海关放行', fu: '查验出区', icon: '🛃', se: '#31e0c8' },
];

const luJing = computed(() => {
  const z = props.jieguo?.shijianzhou || [];
  return JIE_DUAN_MO_BAN.map((mb) => {
    const jilu = z.find((x) => x.huanjie === mb.huanjie);
    return {
      ...mb,
      yiShangLian: !!jilu,
      qianmingYouxiao: !!jilu?.qianmingYouxiao,
      jilu,
      kuaiHao: jilu ? '#' + jilu.qukuaiSuoyin : '-',
      diDian: jilu?.didian || '待流转',
      shiJian: jilu ? syGeshihuaShijian(jilu.chukuaiShijian).slice(5, 16) : '--',
      haXi: jilu ? syDuanHaxi(jilu.qukuaiHash, 8, 6) : '',
    };
  });
});

const yiWanChengShu = computed(() => luJing.value.filter((x) => x.yiShangLian).length);
const jinDu = computed(() => Math.round((yiWanChengShu.value / luJing.value.length) * 100));
</script>

<template>
  <div v-if="jieguo" class="liuZhuanLuJing sy-jiashi-kapian">
    <div class="lvJingTou">
      <div>
        <span class="lvTitle">供应链流转旅程</span>
        <span class="lvSub">{{ jieguo.shangpinXinxi?.shangpinMingcheng }} · {{ jieguo.suyuanMa }}</span>
      </div>
      <div class="lvJinDu">
        <span>{{ yiWanChengShu }}/{{ luJing.length }} 环节已上链</span>
        <el-progress :percentage="jinDu" :stroke-width="6" :show-text="false" color="#31e0c8" />
      </div>
    </div>

    <div class="lvJingTu">
      <template v-for="(duan, i) in luJing" :key="duan.huanjie">
        <div class="lvJieDian" :class="{ 'yiShangLian': duan.yiShangLian, 'weiShangLian': !duan.yiShangLian }">
          <div class="jieDianTu" :style="duan.yiShangLian ? { borderColor: duan.se, boxShadow: `0 0 20px ${duan.se}55` } : {}">
            <span class="iconWen">{{ duan.icon }}</span>
            <span v-if="duan.yiShangLian && duan.qianmingYouxiao" class="gouSe">
              <el-icon><CircleCheck /></el-icon>
            </span>
          </div>
          <div class="jieDianMing" :style="duan.yiShangLian ? { color: duan.se } : {}">{{ duan.ming }}</div>
          <div class="jieDianFu">{{ duan.fu }}</div>
          <div class="jieDianKuai sy-dengkuan" v-if="duan.yiShangLian">{{ duan.kuaiHao }}</div>
          <div class="jieDianDiDian">{{ duan.diDian }}</div>
          <div class="jieDianShiJian sy-dengkuan">{{ duan.shiJian }}</div>
          <div class="jieDianHaXi sy-dengkuan" v-if="duan.haXi">{{ duan.haXi }}</div>
        </div>
        <!-- 环节之间的连线 -->
        <div v-if="i < luJing.length - 1" class="lvLianXian" :class="duan.yiShangLian && luJing[i+1].yiShangLian ? 'quanLiang' : ''">
          <div class="lvLianXianXian"></div>
          <el-icon class="lvJianTou"><ArrowRight /></el-icon>
        </div>
      </template>
    </div>

    <div class="lvJingDi">
      <el-icon><Link /></el-icon>
      <span>每个点亮的环节均由对应角色 Ed25519 签名后写入区块链，勾号表示签名验真通过</span>
    </div>
  </div>
  <div v-else class="lvJingKong sy-jiashi-kapian">
    <el-icon><MapLocation /></el-icon>
    <span>查询溯源码后展示全链路流转旅程</span>
  </div>
</template>

<style scoped>
.liuZhuanLuJing { padding: 18px 20px; }
.lvJingTou { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 22px; }
.lvTitle { display: block; font-size: 15px; font-weight: 700; color: var(--sy-jiashi-wenzi); }
.lvSub { display: block; margin-top: 3px; font-size: 11px; color: var(--sy-jiashi-wenzi-ci); }
.lvJinDu { width: 180px; text-align: right; }
.lvJinDu > span { display: block; margin-bottom: 6px; font-size: 11px; color: var(--sy-jiashi-qing); }
.lvJingTu { display: flex; align-items: flex-start; justify-content: center; padding: 10px 0; }
.lvJieDian { flex: 0 0 118px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.jieDianTu { position: relative; width: 62px; height: 62px; display: flex; align-items: center; justify-content: center; border: 2px dashed rgba(var(--sy-zhu-rgb),0.25); border-radius: 50%; background: rgba(var(--sy-beijing-rgb),0.7); transition: 0.3s; }
.yiShangLian .jieDianTu { border-style: solid; background: rgba(var(--sy-beijing-rgb),0.9); }
.iconWen { font-size: 26px; filter: grayscale(1); opacity: 0.4; }
.yiShangLian .iconWen { filter: none; opacity: 1; }
.gouSe { position: absolute; right: -4px; bottom: -2px; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: var(--sy-jiashi-qing); color: #04121a; }
.jieDianMing { margin-top: 10px; font-size: 13px; font-weight: 700; color: var(--sy-jiashi-wenzi-ci); }
.jieDianFu { margin-top: 2px; font-size: 10px; color: var(--sy-jiashi-wenzi-ci); opacity: 0.7; }
.jieDianKuai { margin-top: 6px; padding: 1px 8px; border-radius: 8px; background: rgba(var(--sy-zhu-rgb),0.14); color: var(--sy-jiashi-lan); font-size: 10px; }
.jieDianDiDian { margin-top: 5px; font-size: 10px; color: var(--sy-jiashi-wenzi); }
.jieDianShiJian { margin-top: 2px; font-size: 9px; color: var(--sy-jiashi-wenzi-ci); }
.jieDianHaXi { margin-top: 2px; font-size: 9px; color: var(--sy-jiashi-qing); opacity: 0.8; }
.lvLianXian { position: relative; flex: 1 1 60px; max-width: 120px; height: 62px; display: flex; align-items: center; justify-content: center; }
.lvLianXianXian { position: absolute; left: 0; right: 0; top: 50%; height: 2px; background: rgba(var(--sy-zhu-rgb),0.18); }
.lvLianXian.quanLiang .lvLianXianXian { background: linear-gradient(90deg, var(--sy-jiashi-lan), var(--sy-jiashi-qing)); background-size: 200% 100%; animation: liuDong 1.8s linear infinite; }
.lvJianTou { position: relative; z-index: 1; color: rgba(var(--sy-zhu-rgb),0.4); font-size: 14px; }
.lvLianXian.quanLiang .lvJianTou { color: var(--sy-jiashi-qing); }
@keyframes liuDong { 0% { background-position: 200% 0; } 100% { background-position: 0 0; } }
.lvJingDi { display: flex; align-items: center; gap: 6px; margin-top: 18px; padding-top: 12px; border-top: 1px dashed var(--sy-jiashi-biankuang); font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.lvJingKong { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px; color: var(--sy-jiashi-wenzi-ci); font-size: 12px; }
@media (max-width: 900px) { .lvJingTu { flex-wrap: wrap; gap: 12px; } .lvLianXian { display: none; } }
</style>
