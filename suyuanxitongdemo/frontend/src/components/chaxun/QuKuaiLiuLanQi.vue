<script setup>
/**
 * 链式区块浏览器 —— 可视化「区块 → 前驱哈希」的衔接关系，
 * 逐块校验 previousHash 是否等于前一块 hash，断裂处红色高亮定位篡改。
 * 新增创新：防篡改实验室 —— 一键在本地视图改写区块数据，
 * 实时观察「改一个块 → 后继全部断裂」，再一键从链上恢复真实账本。
 */
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { Refresh, WarningFilled, CircleCheck, Lock } from '@element-plus/icons-vue';
import { huoquQukuaiLiebiao } from '../../api/jiedianApi.js';
import { syDuanHaxi, syGeshihuaShijian } from '../gongju/syGeshihua.js';

const props = defineProps({
  visible: { type: Boolean, default: false },
});
const emit = defineEmits(['update:visible']);

const qukuaiLiebiao = ref([]);
const xuanzhongSuoyin = ref(1);
const jiazaiZhong = ref(false);
const cuoWu = ref('');
const tamperIndex = ref(null);

// 模拟攻击者改写数据却无法重算合法哈希：把哈希中段替换为固定伪造值
function weiZaoHaXi(hash) {
  const s = String(hash || '');
  return s.length >= 16 ? `${s.slice(0, 8)}deadbeef${s.slice(16)}` : s;
}

// 先应用篡改，再逐块校验链接 —— 篡改块的后继会因为 previousHash 对不上而全部断裂
const shiTu = computed(() => {
  const liebiao = [...qukuaiLiebiao.value].sort((a, b) => a.index - b.index);
  const jiChu = liebiao.map((kuai) => {
    const beiCuangGai = tamperIndex.value === kuai.index;
    const juShuJu = typeof kuai.data === 'string' ? { neiRong: kuai.data } : (kuai.data || {});
    return {
      ...kuai,
      yuanShiHaXi: String(kuai.hash || ''),
      hash: beiCuangGai ? weiZaoHaXi(kuai.hash) : kuai.hash,
      juShuJu: beiCuangGai
        ? { ...juShuJu, huanjieMingcheng: '【篡改】伪造的通关记录', _tampered: true }
        : juShuJu,
      beiCuangGai,
      shiChuangshi: kuai.index === 0,
    };
  });
  return jiChu.map((kuai, i) => {
    const qianKuai = jiChu[i - 1];
    // 创世块前驱固定为 '0'；其余必须与前一块 hash 完全一致
    const lianJieZhengchang = kuai.shiChuangshi
      ? String(kuai.previousHash) === '0'
      : !!qianKuai && String(kuai.previousHash) === String(qianKuai.hash);
    return {
      ...kuai,
      lianJieZhengchang,
      huanjieMingcheng: kuai.juShuJu.huanjieMingcheng || (kuai.shiChuangshi ? '创世区块' : '未知环节'),
      caozuoJuese: kuai.juShuJu.caozuoJuese || 'system',
      suyuanMa: kuai.juShuJu.suyuanMa || '',
      gongyao: kuai.juShuJu.gongyao || '',
      qianming: kuai.juShuJu.qianming || '',
      juShuJu: kuai.juShuJu,
    };
  });
});

const duanlieShu = computed(() => shiTu.value.filter((x) => !x.lianJieZhengchang).length);
const lianWanZheng = computed(() => shiTu.value.length > 0 && duanlieShu.value === 0);
const dangqianKuai = computed(() => shiTu.value.find((x) => x.index === xuanzhongSuoyin.value) || shiTu.value[0]);
const cuangaiKuai = computed(() => shiTu.value.find((x) => x.beiCuangGai));

async function jiazai() {
  jiazaiZhong.value = true;
  cuoWu.value = '';
  tamperIndex.value = null;
  try {
    const jieguo = await huoquQukuaiLiebiao();
    qukuaiLiebiao.value = jieguo.qukuaiLiebiao || [];
    if (qukuaiLiebiao.value.length > 1 && !dangqianKuai.value) xuanzhongSuoyin.value = 1;
  } catch (err) {
    cuoWu.value = err.message || '账本加载失败';
  } finally {
    jiazaiZhong.value = false;
  }
}

function kaishiCuangai() {
  if (!shiTu.value.length) return;
  if (xuanzhongSuoyin.value === 0) {
    ElMessage.warning('创世区块请保留，请选择 #1 及之后的区块进行演示');
    return;
  }
  tamperIndex.value = xuanzhongSuoyin.value;
  ElMessage.warning(`已在本地视图篡改区块 #${tamperIndex.value}，注意观察后继哈希链`);
}

async function huifuZhenshi() {
  tamperIndex.value = null;
  await jiazai();
  ElMessage.success('已从链上重新拉取真实账本，哈希链恢复完整');
}

function open() {
  emit('update:visible', true);
  jiazai();
}
function close() {
  emit('update:visible', false);
}
defineExpose({ open });
</script>

<template>
  <el-dialog
    :model-value="visible"
    @update:model-value="emit('update:visible', $event)"
    @open="jiazai"
    title="链式区块浏览器 · 哈希衔接校验"
    width="1080px"
    top="6vh"
    class="qukuaiLiuLanQi"
    destroy-on-close
  >
    <div class="liuLanQiNei">
      <div class="liuLanQiTou">
        <div class="touZuo">
          <span class="touBiaoQian">区块总数</span>
          <strong class="touShuZi">{{ shiTu.length }}</strong>
        </div>
        <div class="touZhong">
          <div class="lianJieZhuangTai" :class="lianWanZheng ? 'wanZheng' : 'duanLie'">
            <el-icon><component :is="lianWanZheng ? CircleCheck : WarningFilled" /></el-icon>
            {{ lianWanZheng
              ? '链式结构完整 · 全部哈希衔接正确'
              : (cuangaiKuai
                ? `区块 #${cuangaiKuai.index} 数据被篡改 · ${duanlieShu} 处哈希断裂 · 后继链失效`
                : `检测到 ${duanlieShu} 处哈希断裂 · 疑似篡改`) }}
          </div>
        </div>
        <el-button size="small" :loading="jiazaiZhong" @click="jiazai">
          <el-icon><Refresh /></el-icon> 重新拉取账本
        </el-button>
      </div>

      <div v-if="cuoWu" class="cuoWuTiShi">{{ cuoWu }}</div>

      <template v-else>
      <!-- 创新：防篡改实验室 —— 改一个块，看整条链断裂 -->
      <div class="shiyanGongju">
        <span class="shiyanBiaoqian"><el-icon><Lock /></el-icon> 防篡改实验室</span>
        <el-button size="small" type="danger" plain :disabled="!!cuangaiKuai || !shiTu.length" @click="kaishiCuangai">
          <el-icon><WarningFilled /></el-icon> 模拟篡改区块 #{{ xuanzhongSuoyin }}
        </el-button>
        <el-button size="small" :disabled="!cuangaiKuai" @click="huifuZhenshi">
          <el-icon><Refresh /></el-icon> 恢复链上真实数据
        </el-button>
        <span v-if="cuangaiKuai" class="shiyanJieguo">
          已改写 #{{ cuangaiKuai.index }} 的数据，导致 {{ duanlieShu }} 个后继区块哈希断裂
        </span>
        <span v-else class="shiyanShuoming">选中任意区块后点击「模拟篡改」，观察哈希链如何断裂</span>
      </div>

      <div class="lianTiao">
        <div
          v-for="(kuai, i) in shiTu"
          :key="kuai.index"
          class="kuaiJieDian"
          :class="{
            'xuanZhong': xuanzhongSuoyin === kuai.index,
            'duanLie': !kuai.lianJieZhengchang,
            'chuangShi': kuai.shiChuangshi,
            'beiCuangGai': kuai.beiCuangGai,
          }"
          @click="xuanzhongSuoyin = kuai.index"
        >
          <!-- 区块间的衔接连线 -->
          <div v-if="i > 0" class="lianXian" :class="kuai.lianJieZhengchang ? 'zhengchang' : 'duanlie'">
            <span class="lianXianWen">{{ kuai.lianJieZhengchang ? 'prev = hash ✓' : '哈希不匹配 ✗' }}</span>
          </div>
          <div class="kuaiKuang">
            <div class="kuaiTop">
              <span class="kuaiHao">#{{ kuai.index }}</span>
              <span class="kuaiJuese">{{ kuai.caozuoJuese }}</span>
            </div>
            <div class="kuaiHuanjie">{{ kuai.huanjieMingcheng }}</div>
            <div class="kuaiHaXi sy-dengkuan">{{ syDuanHaxi(kuai.hash, 10, 6) }}</div>
            <div class="kuaiShijian">{{ syGeshihuaShijian(kuai.timestamp).slice(5, 16) }}</div>
            <div v-if="kuai.shiChuangshi" class="chuangShiBiao">创世</div>
            <div v-if="!kuai.lianJieZhengchang" class="duanLieBiao">断裂</div>
            <div v-if="kuai.beiCuangGai" class="cuangaiBiao">已篡改</div>
          </div>
        </div>
      </div>
      </template>

      <!-- 选中区块详情 -->
      <div v-if="dangqianKuai" class="kuaiXiangQing sy-jiashi-kapian">
        <div class="xiangQingBiaoTou">
          <span>区块 #{{ dangqianKuai.index }} 详情</span>
          <el-tag
            size="small"
            :type="dangqianKuai.beiCuangGai ? 'danger' : (dangqianKuai.lianJieZhengchang ? 'success' : 'danger')"
            effect="dark"
          >
            {{ dangqianKuai.beiCuangGai
              ? '数据已被篡改 · 哈希不匹配'
              : (dangqianKuai.lianJieZhengchang ? '哈希衔接正常' : '哈希衔接异常') }}
          </el-tag>
        </div>
        <div class="xiangQingZiDuan">
          <div class="ziDuanHang"><span>当前哈希</span><code class="sy-dengkuan">{{ dangqianKuai.hash }}</code></div>
          <div v-if="dangqianKuai.beiCuangGai" class="ziDuanHang cuangaiDuiBi">
            <span>链上原始哈希（未被篡改）</span><code class="sy-dengkuan">{{ dangqianKuai.yuanShiHaXi }}</code>
          </div>
          <div class="ziDuanHang"><span>前驱哈希</span><code class="sy-dengkuan">{{ dangqianKuai.previousHash }}</code></div>
          <div class="ziDuanHang"><span>随机数 nonce</span><code class="sy-dengkuan">{{ dangqianKuai.nonce }}</code></div>
          <div class="ziDuanHang"><span>时间戳</span><span>{{ syGeshihuaShijian(dangqianKuai.timestamp) }}</span></div>
          <div v-if="dangqianKuai.suyuanMa" class="ziDuanHang"><span>溯源码</span><code class="sy-dengkuan">{{ dangqianKuai.suyuanMa }}</code></div>
          <div v-if="dangqianKuai.gongyao" class="ziDuanHang">
            <span>签名公钥</span><code class="sy-dengkuan gongyaoWen">{{ syDuanHaxi(dangqianKuai.gongyao.replace(/\s+/g, ''), 24, 12) }}</code>
          </div>
        </div>
        <div class="shujuYuLanBiaoTou">区块数据（data）</div>
        <pre class="shujuYuLan">{{ JSON.stringify(dangqianKuai.juShuJu, null, 2) }}</pre>
      </div>
    </div>

    <template #footer>
      <el-button @click="close">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.liuLanQiNei { min-height: 460px; }
.liuLanQiTou { display: flex; align-items: center; gap: 16px; padding: 12px 16px; border: 1px solid var(--sy-jiashi-biankuang); border-radius: 12px; background: rgba(var(--sy-beijing-rgb), 0.6); }
.touZuo { display: flex; flex-direction: column; min-width: 96px; }
.touBiaoQian { font-size: 11px; color: var(--sy-jiashi-wenzi-ci); }
.touShuZi { font-size: 26px; color: var(--sy-jiashi-lan); font-variant-numeric: tabular-nums; }
.touZhong { flex: 1; }
.lianJieZhuangTai { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 20px; font-size: 13px; font-weight: 600; }
.lianJieZhuangTai.wanZheng { color: var(--sy-jiashi-qing); background: rgba(var(--sy-qing-rgb), 0.1); border: 1px solid rgba(var(--sy-qing-rgb), 0.3); }
.lianJieZhuangTai.duanLie { color: var(--sy-jiashi-hong); background: rgba(var(--sy-hong-rgb), 0.1); border: 1px solid rgba(var(--sy-hong-rgb), 0.3); }
.cuoWuTiShi { margin-top: 12px; padding: 12px; border-radius: 8px; color: var(--sy-jiashi-hong); background: rgba(var(--sy-hong-rgb), 0.1); font-size: 13px; }
.lianTiao { display: flex; align-items: stretch; gap: 0; margin: 18px 0; padding: 8px 2px 18px; overflow-x: auto; }
.kuaiJieDian { position: relative; flex: 0 0 auto; display: flex; align-items: center; }
.lianXian { position: relative; width: 52px; height: 2px; flex: 0 0 52px; }
.lianXian.zhengchang { background: linear-gradient(90deg, var(--sy-jiashi-qing), var(--sy-jiashi-lan)); }
.lianXian.duanlie { background: repeating-linear-gradient(90deg, var(--sy-jiashi-hong) 0 6px, transparent 6px 12px); }
.lianXianWen { position: absolute; top: -18px; left: 50%; transform: translateX(-50%); white-space: nowrap; font-size: 9px; color: var(--sy-jiashi-wenzi-ci); }
.lianXian.duanlie .lianXianWen { color: var(--sy-jiashi-hong); }
.kuaiKuang { position: relative; width: 132px; padding: 12px 10px; border: 1px solid var(--sy-jiashi-biankuang); border-radius: 10px; background: linear-gradient(160deg, rgba(var(--sy-beijing-rgb), 0.9), rgba(var(--sy-beijing-rgb), 0.9)); cursor: pointer; transition: 0.2s; }
.kuaiKuang:hover { transform: translateY(-3px); border-color: var(--sy-jiashi-biankuang-liang); }
.kuaiJieDian.xuanZhong .kuaiKuang { border-color: var(--sy-jiashi-lan); box-shadow: 0 0 18px rgba(var(--sy-zhu-rgb), 0.35); }
.kuaiJieDian.duanLie .kuaiKuang { border-color: var(--sy-jiashi-hong); box-shadow: 0 0 14px rgba(var(--sy-hong-rgb), 0.3); }
.kuaiTop { display: flex; justify-content: space-between; align-items: center; }
.kuaiHao { font-size: 15px; font-weight: 700; color: var(--sy-jiashi-lan); }
.kuaiJuese { font-size: 9px; color: var(--sy-jiashi-wenzi-ci); }
.kuaiHuanjie { margin: 8px 0 6px; font-size: 12px; font-weight: 600; color: var(--sy-jiashi-wenzi); }
.kuaiHaXi { font-size: 10px; color: var(--sy-jiashi-qing); }
.kuaiShijian { margin-top: 6px; font-size: 9px; color: var(--sy-jiashi-wenzi-ci); }
.chuangShiBiao, .duanLieBiao { position: absolute; top: -8px; right: 6px; padding: 1px 6px; border-radius: 8px; font-size: 9px; }
.chuangShiBiao { background: var(--sy-jiashi-zi); color: #fff; }
.duanLieBiao { background: var(--sy-jiashi-hong); color: #fff; }
.kuaiXiangQing { padding: 16px; }
.xiangQingBiaoTou { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 14px; font-weight: 700; color: var(--sy-jiashi-wenzi); }
.xiangQingZiDuan { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; }
.ziDuanHang { display: flex; flex-direction: column; gap: 3px; padding: 6px 0; border-bottom: 1px dashed var(--sy-jiashi-biankuang); }
.ziDuanHang > span:first-child { font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.ziDuanHang code { font-size: 11px; color: var(--sy-jiashi-qing); word-break: break-all; }
.gongyaoWen { color: var(--sy-jiashi-zi) !important; }
.shujuYuLanBiaoTou { margin: 14px 0 6px; font-size: 11px; color: var(--sy-jiashi-wenzi-ci); }
.shujuYuLan { max-height: 160px; overflow: auto; margin: 0; padding: 12px; border-radius: 8px; background: rgba(var(--sy-beijing-rgb), 0.8); color: var(--sy-jiashi-qing); font-size: 10px; line-height: 1.5; }

/* ===== 创新：防篡改实验室 ===== */
.shiyanGongju {
  display: flex; align-items: center; flex-wrap: wrap; gap: 10px;
  margin-top: 12px; padding: 10px 14px; border-radius: 11px;
  border: 1px dashed rgba(var(--sy-hong-rgb), 0.45);
  background: rgba(var(--sy-hong-rgb), 0.06);
}
.shiyanBiaoqian {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 11px; font-weight: 700; letter-spacing: 0.03em;
  color: var(--sy-jiashi-hong);
}
.shiyanShuoming { font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.shiyanJieguo { font-size: 11px; font-weight: 600; color: var(--sy-jiashi-hong); }
.kuaiJieDian.beiCuangGai .kuaiKuang {
  border-color: var(--sy-jiashi-hong) !important;
  box-shadow: 0 0 0 2px rgba(var(--sy-hong-rgb), 0.25), 0 0 22px rgba(var(--sy-hong-rgb), 0.45) !important;
  animation: cuangaiShan 1.5s ease-in-out infinite;
}
@keyframes cuangaiShan { 0%, 100% { opacity: 1; } 50% { opacity: 0.82; } }
.cuangaiBiao {
  position: absolute; top: -8px; left: 6px; padding: 1px 6px;
  border-radius: 8px; background: var(--sy-jiashi-hong); color: #fff; font-size: 9px;
}
.cuangaiDuiBi {
  border-bottom-style: solid !important;
  border-bottom-color: rgba(var(--sy-hong-rgb), 0.4) !important;
}
.cuangaiDuiBi code { color: var(--sy-jiashi-hong) !important; text-decoration: line-through; }
@media (prefers-reduced-motion: reduce) {
  .kuaiJieDian.beiCuangGai .kuaiKuang { animation: none; }
}
</style>
