<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Fold, Expand, Refresh, Link, DataLine, CircleCheck, Monitor, EditPen, Search, Collection } from '@element-plus/icons-vue';
import {
  syChufaQuanwangShuaxin,
  syQuanwangShuaxinZhong,
  syQuanwangShuaxinXinhao,
} from './gongju/syShuaxinTongzhi.js';
import { jueseXuanxiangLiebiao } from '../peizhi/jueseZidian.js';

const props = defineProps({
  zhanKai: { type: Boolean, default: true },
  jiedianLiebiao: { type: Array, default: () => [] },
  dangqianJuese: { type: String, default: 'gongyingshang' },
  quanwangYizhi: { type: Boolean, default: false },
});
const emit = defineEmits(['qiehuan']);

const route = useRoute();
const router = useRouter();
const activeMenu = computed(() => route.path);

// 三个图标 Monitor / EditPen / Search 由 main.js 全局注册
const caidanLiebiao = [
  { path: '/jiankong', biaoti: '节点监控', icon: Monitor },
  { path: '/luru', biaoti: '流转存证', icon: EditPen },
  { path: '/chaxun', biaoti: '溯源验真', icon: Search },
  { path: '/zhaohui', biaoti: '批次召回', icon: Collection },
];

const jiedianJiankang = computed(() => {
  const liebiao = props.jiedianLiebiao;
  if (!liebiao.length) return [];
  return jueseXuanxiangLiebiao.map((peizhi) => {
    const jiedian = liebiao.find((xiang) => xiang.juese === peizhi.juese);
    return {
      juese: peizhi.juese,
      mingcheng: peizhi.mingcheng,
      zaixian: !!jiedian?.zaixian,
      kuai: jiedian?.blockCount ?? '-',
      dangqian: peizhi.juese === props.dangqianJuese,
    };
  });
});

const zaiXianShu = computed(() => jiedianJiankang.value.filter((xiang) => xiang.zaixian).length);

function tiaozhuan(path) {
  if (path !== route.path) router.push(path);
}

function qiehuanCeBian() {
  emit('qiehuan');
}

function shuaxinQuanwang() {
  syChufaQuanwangShuaxin();
  ElMessage.info('已触发全网状态巡检');
}
</script>

<template>
  <aside class="ceBianLan" :class="{ 'shiShouQi': !zhanKai }">
    <!-- 品牌区 -->
    <div class="pinPaiQu">
      <div class="pinPaiTuBiao">
        <img src="/pic2.png" alt="三亚学院校徽" class="xiaoHuiTu" />
        <span class="saoMiaoGuang sy-saomiao"></span>
      </div>
      <div v-if="zhanKai" class="pinPaiWenBen">
        <div class="pinPaiMing">自贸港溯源存证</div>
        <div class="pinPaiFu">TRACEABILITY COCKPIT</div>
      </div>
    </div>

    <!-- 迷你链健康可视化 -->
    <div class="jianKangQu" :class="{ 'jinXianShi': !zhanKai }">
      <div v-if="zhanKai" class="quBiaoTi">
        <el-icon><DataLine /></el-icon>
        <span>链上脉搏</span>
        <span class="pulseCount sy-kuaigao">{{ zaiXianShu }}/{{ jiedianJiankang.length || 3 }}</span>
      </div>
      <div class="maiChongTiao">
        <div
          v-for="xiang in jiedianJiankang"
          :key="xiang.juese"
          class="maiChongDuan"
          :class="{
            'duanKai': !xiang.zaixian,
            'dangqianJuese': xiang.dangqian,
          }"
          :title="`${xiang.mingcheng} · 块高 #${xiang.kuai}`"
        >
          <span class="sy-jiankang-dian" :class="{ lixian: !xiang.zaixian }"></span>
          <template v-if="zhanKai">
            <span class="duanMing">{{ xiang.mingcheng }}</span>
            <span class="duanKuai sy-kuaigao">#{{ xiang.kuai }}</span>
          </template>
        </div>
      </div>
      <div v-if="zhanKai" class="yizhiXing">
        <el-icon :class="quanwangYizhi ? 'zhengchangSe' : 'yichangSe'">
          <CircleCheck v-if="quanwangYizhi" /><Refresh v-else />
        </el-icon>
        <span>{{ quanwangYizhi ? '全网账本哈希一致' : '账本待同步校验' }}</span>
      </div>

      <!-- 创新：P2P 拓扑图 -->
      <div v-if="zhanKai" class="tuopuQu">
        <div class="tuopuBiaoTi">P2P 网络拓扑</div>
        <svg viewBox="0 0 200 92" class="tuopuSvg">
          <!-- 连线：供应商-物流、供应商-海关、物流-海关 -->
          <line x1="30" y1="70" x2="100" y2="22" class="tuopuXian" :class="{ duanKai: !jiedianJiankang[0]?.zaixian || !jiedianJiankang[1]?.zaixian }" />
          <line x1="30" y1="70" x2="170" y2="70" class="tuopuXian" :class="{ duanKai: !jiedianJiankang[0]?.zaixian || !jiedianJiankang[2]?.zaixian }" />
          <line x1="100" y1="22" x2="170" y2="70" class="tuopuXian" :class="{ duanKai: !jiedianJiankang[1]?.zaixian || !jiedianJiankang[2]?.zaixian }" />
          <!-- 三个节点 -->
          <g
            v-for="(xiang, index) in jiedianJiankang"
            :key="xiang.juese"
            :class="{ 'jieDianLiXian': !xiang.zaixian }"
          >
            <circle
              :cx="[30, 100, 170][index]" :cy="[70, 22, 70][index]" r="12"
              class="tuopuJieDian" :class="{ 'dangqian': xiang.dangqian }"
            />
            <circle
              :cx="[30, 100, 170][index]" :cy="[70, 22, 70][index]" r="4"
              class="tuopuHeXin"
            />
            <text
              :x="[30, 100, 170][index]" :y="[88, 12, 88][index]"
              class="tuopuWenZi" text-anchor="middle"
            >{{ ['供应商', '物流', '海关'][index] }}</text>
          </g>
          <g v-if="!jiedianJiankang.length">
            <circle cx="30" cy="70" r="12" class="tuopuJieDian" />
            <circle cx="100" cy="22" r="12" class="tuopuJieDian" />
            <circle cx="170" cy="70" r="12" class="tuopuJieDian" />
            <text x="30" y="88" class="tuopuWenZi" text-anchor="middle">供应商</text>
            <text x="100" y="12" class="tuopuWenZi" text-anchor="middle">物流</text>
            <text x="170" y="88" class="tuopuWenZi" text-anchor="middle">海关</text>
          </g>
        </svg>
      </div>
    </div>

    <!-- 导航菜单 -->
    <div class="caiDanQu">
      <div v-if="zhanKai" class="fenLeiBiaoTi">工作空间</div>
      <el-menu
        :default-active="activeMenu"
        :collapse="!zhanKai"
        class="zhuCaiDan"
        @select="tiaozhuan"
      >
        <el-menu-item v-for="xiang in caidanLiebiao" :key="xiang.path" :index="xiang.path">
          <el-icon><component :is="xiang.icon" /></el-icon>
          <template #title>{{ xiang.biaoti }}</template>
        </el-menu-item>
      </el-menu>
    </div>

    <!-- 快捷操作区 -->
    <div v-if="zhanKai" class="kuaiJieQu">
      <div class="fenLeiBiaoTi">快捷操作</div>
      <button class="sy-kuaisu-cipian kuaiJiePian" @click="tiaozhuan('/luru')">
        <el-icon><Refresh /></el-icon>
        <span>新建上链流转</span>
        <span class="kuaiJieJian">⌘2</span>
      </button>
      <button class="sy-kuaisu-cipian kuaiJiePian" @click="tiaozhuan('/chaxun')">
        <el-icon><DataLine /></el-icon>
        <span>扫码验真查询</span>
        <span class="kuaiJieJian">⌘3</span>
      </button>
    </div>

    <!-- 底部区 -->
    <div class="diBuQu">
      <button class="sy-zhedie-anniu zheDieAnniu" :title="zhanKai ? '收起' : '展开'" @click="qiehuanCeBian">
        <el-icon><Fold v-if="zhanKai" /><Expand v-else /></el-icon>
        <span v-if="zhanKai">收起侧边栏</span>
      </button>
      <button
        class="shuaxinAnniu"
        :class="{ 'shuaxinZhong': syQuanwangShuaxinZhong }"
        :disabled="syQuanwangShuaxinZhong"
        @click="shuaxinQuanwang"
      >
        <el-icon :class="{ 'is-loading': syQuanwangShuaxinZhong }"><Refresh /></el-icon>
        <span v-if="zhanKai">刷新全网状态</span>
      </button>
      <div v-if="zhanKai" class="xiTongXinXi">
        <div class="xinXiHang">Ed25519 签名 · 三节点 P2P</div>
        <div class="xinXiHang banQuan">刷新序号 {{ syQuanwangShuaxinXinhao }}</div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.ceBianLan {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, rgba(var(--sy-beijing-rgb), 0.97), rgba(var(--sy-beijing-rgb), 0.98));
  border-right: 1px solid var(--sy-jiashi-biankuang);
  transition: width 0.28s var(--sy-tanxing-quxian);
  overflow: hidden;
}

/* 品牌 */
.pinPaiQu {
  height: 76px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border-bottom: 1px solid var(--sy-jiashi-biankuang);
  overflow: hidden;
}
.pinPaiTuBiao {
  position: relative;
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #ffffff;
  box-shadow: 0 4px 16px rgba(var(--sy-zhu-rgb), 0.4);
}
.xiaoHuiTu {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  overflow: hidden;
}
.saoMiaoGuang {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 40%;
  background: linear-gradient(180deg, transparent, rgba(255,255,255, 0.45), transparent);
}
.pinPaiWenBen { min-width: 0; white-space: nowrap; }
.pinPaiMing { color: var(--sy-jiashi-wenzi); font-size: 14px; font-weight: 650; }
.pinPaiFu { margin-top: 2px; color: var(--sy-jiashi-lan); font-size: 9px; letter-spacing: 0.09em; }

/* 链健康 */
.jianKangQu {
  flex-shrink: 0;
  padding: 14px 12px;
  border-bottom: 1px solid var(--sy-jiashi-biankuang);
  overflow: hidden;
}
.quBiaoTi {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 4px 10px;
  font-size: 11px;
  color: var(--sy-jiashi-wenzi-ci);
}
.quBiaoTi .el-icon { color: var(--sy-jiashi-qing); }
.pulseCount { margin-left: auto; color: var(--sy-jiashi-qing); font-size: 11px; }
.maiChongTiao { display: flex; flex-direction: column; gap: 5px; }
.maiChongDuan {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: rgba(var(--sy-qing-rgb), 0.05);
  color: var(--sy-jiashi-wenzi-ci);
  font-size: 11px;
  transition: all 0.2s ease;
}
.maiChongDuan.dangqianJuese {
  border-color: var(--sy-jiashi-biankuang-liang);
  background: rgba(var(--sy-zhu-rgb), 0.12);
}
.maiChongDuan.duanKai { background: rgba(var(--sy-hong-rgb), 0.07); }
.duanMing { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.duanKuai { color: var(--sy-jiashi-qing); font-size: 10px; }
.duanKai .duanKuai { color: var(--sy-jiashi-hong); }
.jinXianShi .maiChongDuan { justify-content: center; padding: 0; }
.yizhiXing {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 4px 0;
  font-size: 10px;
  color: var(--sy-jiashi-wenzi-ci);
  white-space: nowrap;
}
.zhengchangSe { color: var(--sy-jiashi-qing); }
.yichangSe { color: var(--sy-jiashi-hong); }

/* 菜单 */
.caiDanQu { flex: 1; min-height: 0; padding-top: 10px; overflow-y: auto; }
.fenLeiBiaoTi {
  padding: 4px 20px 8px;
  font-size: 10px;
  letter-spacing: 0.08em;
  color: rgba(var(--sy-ci-rgb), 0.5);
  white-space: nowrap;
}
.zhuCaiDan {
  --el-menu-bg-color: transparent;
  --el-menu-text-color: rgba(var(--sy-wenzi-rgb), 0.72);
  --el-menu-active-color: #ffffff;
  --el-menu-hover-bg-color: rgba(var(--sy-zhu-rgb), 0.08);
  --el-menu-item-height: 44px;
  --el-menu-item-font-size: 13px;
  background: transparent;
  border-right: none;
  padding: 0 8px;
}
.zhuCaiDan :deep(.el-menu-item) {
  border-radius: 10px;
  margin-bottom: 4px;
  transition: background 0.2s ease, color 0.2s ease;
}
.zhuCaiDan :deep(.el-menu-item.is-active) {
  background: linear-gradient(90deg, rgba(var(--sy-zhu-rgb), 0.32), rgba(var(--sy-zi-rgb), 0.1)) !important;
  box-shadow: inset 2px 0 0 var(--sy-jiashi-lan);
}
.zhuCaiDan :deep(.el-menu-item .el-icon) { font-size: 16px; }

/* 快捷操作 */
.kuaiJieQu { flex-shrink: 0; padding: 10px 12px; border-top: 1px solid var(--sy-jiashi-biankuang); }
.kuaiJiePian {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 7px;
  color: var(--sy-jiashi-wenzi-ci);
  font-size: 11px;
  cursor: pointer;
  text-align: left;
}
.kuaiJiePian:hover { color: var(--sy-jiashi-wenzi); }
.kuaiJiePian .el-icon { color: var(--sy-jiashi-lan); }
.kuaiJieJian {
  margin-left: auto;
  font-size: 9px;
  color: rgba(var(--sy-ci-rgb), 0.5);
  border: 1px solid var(--sy-jiashi-biankuang);
  border-radius: 4px;
  padding: 1px 4px;
}

/* 底部 */
.diBuQu {
  flex-shrink: 0;
  padding: 12px;
  border-top: 1px solid var(--sy-jiashi-biankuang);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.zheDieAnniu { width: 100%; justify-content: center; font-size: 11px; }
.shuaxinAnniu {
  width: 100%;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: 9px;
  border: 1px solid rgba(var(--sy-zhu-rgb), 0.35);
  background: linear-gradient(90deg, rgba(var(--sy-zhu-rgb), 0.22), rgba(var(--sy-zi-rgb), 0.16));
  color: var(--sy-jiashi-wenzi);
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.shuaxinAnniu:hover { border-color: var(--sy-jiashi-lan); background: rgba(var(--sy-zhu-rgb), 0.32); }
.shuaxinAnniu.shuaxinZhong { opacity: 0.65; cursor: wait; }
.xiTongXinXi {
  font-size: 10px;
  line-height: 1.8;
  color: rgba(var(--sy-ci-rgb), 0.5);
  text-align: center;
  white-space: nowrap;
}
.banQuan { color: rgba(var(--sy-ci-rgb), 0.3); }

/* 创新：P2P 拓扑图 */
.tuopuQu {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--sy-jiashi-biankuang);
  overflow: hidden;
}
.tuopuBiaoTi {
  font-size: 10px;
  color: rgba(var(--sy-ci-rgb), 0.55);
  margin-bottom: 2px;
  padding-left: 4px;
}
.tuopuSvg { width: 100%; height: 84px; display: block; }
.tuopuXian {
  stroke: var(--sy-jiashi-qing);
  stroke-width: 1.4;
  opacity: 0.5;
  stroke-dasharray: 4 3;
  animation: tuopuLiuDong 1.6s linear infinite;
}
.tuopuXian.duanKai { stroke: var(--sy-jiashi-hong); opacity: 0.35; animation: none; }
@keyframes tuopuLiuDong { to { stroke-dashoffset: -14; } }
.tuopuJieDian {
  fill: rgba(var(--sy-zhu-rgb), 0.15);
  stroke: var(--sy-jiashi-lan);
  stroke-width: 1.6;
}
.tuopuJieDian.dangqian { fill: rgba(var(--sy-qing-rgb), 0.22); stroke: var(--sy-jiashi-qing); }
.jieDianLiXian .tuopuJieDian { stroke: var(--sy-jiashi-hong); fill: rgba(var(--sy-hong-rgb), 0.12); }
.tuopuHeXin { fill: var(--sy-jiashi-lan); }
.jieDianLiXian .tuopuHeXin { fill: var(--sy-jiashi-hong); }
.tuopuWenZi { fill: var(--sy-jiashi-wenzi-ci); font-size: 9px; }
</style>
