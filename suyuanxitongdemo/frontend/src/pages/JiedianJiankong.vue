<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import JiedianKapianZu from '../components/jiankong/JiedianKapianZu.vue'
import QukuaiLiulanqi from '../components/jiankong/QukuaiLiulanqi.vue'
import { huoquJiedianZhuangtai, chufaJiedianTongbu, huoquQukuaiLiebiao } from '../api/jiedianApi.js'
import { syQuanwangShuaxinXinhao, syQuanwangShuaxinZhong } from '../components/gongju/syShuaxinTongzhi.js'
import { jianceFengxian, SANJI_DENGJI } from '../components/gongju/syFengxianJiancha.js'

/* ===== 全网节点与账本状态 ===== */
const jiedianLiebiao = ref([])
const quanwangYizhi = ref(false)
const jiazaiZhong = ref(false)
const zuihouShuaxin = ref('')
const tongbuZhongJuese = ref('')
const cuowuTishi = ref('')
const qukuaiLiebiao = ref([])
const laiyuanMingcheng = ref('')
const lianYouxiao = ref(true)

const zaixianShu = computed(() => jiedianLiebiao.value.filter((j) => j.zaixian).length)

const zhuangtaiHengfuWenben = computed(() => {
  if (jiedianLiebiao.value.length === 0) {
    return '正在巡检节点状态...'
  }
  if (quanwangYizhi.value && zaixianShu.value === 3) {
    return '全网 3 节点在线 · 最新区块哈希一致 · 整链校验通过'
  }
  if (quanwangYizhi.value) {
    return `${zaixianShu.value}/3 节点在线 · 在线节点账本一致（存在离线节点）`
  }
  return '检测到节点离线或账本校验异常，请核查异常卡片并触发同步恢复'
})

// 并发加载节点巡检状态与健康区块链账本
async function jiazaiQuanwangShuju() {
  jiazaiZhong.value = true
  syQuanwangShuaxinZhong.value = true
  cuowuTishi.value = ''
  try {
    const [zhuangtaiJieguo, qukuaiJieguo] = await Promise.allSettled([
      huoquJiedianZhuangtai(),
      huoquQukuaiLiebiao(),
    ])

    if (zhuangtaiJieguo.status === 'fulfilled') {
      quanwangYizhi.value = Boolean(zhuangtaiJieguo.value.quanwangYizhi)
      jiedianLiebiao.value = zhuangtaiJieguo.value.jiedianLiebiao || []
    } else {
      cuowuTishi.value = `巡检节点失败：${zhuangtaiJieguo.reason?.message || '请确认业务后端 4000 端口已启动'}`
    }

    if (qukuaiJieguo.status === 'fulfilled') {
      qukuaiLiebiao.value = qukuaiJieguo.value.qukuaiLiebiao || qukuaiJieguo.value.shuju || []
      laiyuanMingcheng.value = qukuaiJieguo.value.laiyuanMingcheng || qukuaiJieguo.value.laiyuanJiedian || ''
      lianYouxiao.value = Boolean(qukuaiJieguo.value.lianYouxiao)
    } else if (!cuowuTishi.value) {
      cuowuTishi.value = `读取区块账本失败：${qukuaiJieguo.reason?.message || '所有节点均离线'}`
    }
    zuihouShuaxin.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  } finally {
    jiazaiZhong.value = false
    syQuanwangShuaxinZhong.value = false
  }
}

// 点击节点卡片上的同步按钮
async function chuliJiedianTongbu(juese) {
  tongbuZhongJuese.value = juese
  try {
    const jieguo = await chufaJiedianTongbu(juese)
    ElMessage.success(jieguo.xiaoxi || '已触发同步请求')
    // 等待底层 P2P TCP 同步完成后刷新页面状态
    await new Promise((resolve) => setTimeout(resolve, 450))
    await jiazaiQuanwangShuju()
  } catch (err) {
    ElMessage.error(err.message || '触发同步失败')
  } finally {
    tongbuZhongJuese.value = ''
  }
}

/* ===== 风险告警区：固定演示 3 条示例 + 可联动真实检测 ===== */
const yujingLiebiao = ref([])
const jianceZhong = ref(false)
// 三条示例：批次重复流转（待核实）、节点时间倒挂（异常）、哈希校验异常（异常）
const SHILI_YUJING = [
  {
    id: 'demo-R1', guize: 'R1', leixing: '批次重复流转', sanji: SANJI_DENGJI.daishishi,
    yan: '溯源码 FTP-2026-0001 在「自贸港保税入库」环节出现 2 次（区块 #2、#5），存在重复存证风险。',
    zhengju: { suyuanMa: 'FTP-2026-0001' }, shijian: '2026-07-18 09:42:11',
  },
  {
    id: 'demo-R2', guize: 'R2', leixing: '节点时间倒挂', sanji: SANJI_DENGJI.yichang,
    yan: '区块 #8 的写入时间早于前一块 #7，流转时间线疑似被篡改。',
    zhengju: { suyuanMa: 'FTP-2026-0002' }, shijian: '2026-07-18 10:03:27',
  },
  {
    id: 'demo-hash', guize: 'R4', leixing: '哈希校验异常', sanji: SANJI_DENGJI.yichang,
    yan: '海外供应商节点账本最新哈希与其余两节点不一致，全网校验未通过。',
    zhengju: { suyuanMa: 'FTP-2026-0003' }, shijian: '2026-07-18 10:15:46',
  },
]
const sanjiTongji = computed(() => ({
  zhengchang: yujingLiebiao.value.filter((x) => x.sanji?.lei === 'zhengchang').length,
  daishishi: yujingLiebiao.value.filter((x) => x.sanji?.lei === 'daishishi').length,
  yichang: yujingLiebiao.value.filter((x) => x.sanji?.lei === 'yichang').length,
}))
function sanjiSei(lei) { return SANJI_DENGJI[lei]?.se || SANJI_DENGJI.zhengchang.se }

async function jianceZhenshi() {
  jianceZhong.value = true
  try {
    let liebiao = qukuaiLiebiao.value
    if (!liebiao.length) {
      const jieguo = await huoquQukuaiLiebiao()
      liebiao = jieguo.qukuaiLiebiao || jieguo.shuju || []
    }
    const zhenshi = jianceFengxian({ qukuaiLiebiao: liebiao, jiedianLiebiao: jiedianLiebiao.value, quanwangYizhi: quanwangYizhi.value })
    if (zhenshi.length) {
      yujingLiebiao.value = zhenshi
      ElMessage.success(`链上实时检测：发现 ${zhenshi.length} 条风险`)
    } else {
      yujingLiebiao.value = SHILI_YUJING
      ElMessage.info('链上当前无风险，展示 3 条教学示例')
    }
  } catch (err) {
    yujingLiebiao.value = SHILI_YUJING
    ElMessage.info('已切换到演示告警数据')
  } finally { jianceZhong.value = false }
}

// 监听侧边栏刷新信号
watch(syQuanwangShuaxinXinhao, () => {
  jiazaiQuanwangShuju()
})

onMounted(() => {
  jiazaiQuanwangShuju()
  yujingLiebiao.value = SHILI_YUJING
})
</script>

<template>
  <div class="jiedianjiankong yemian sy-yemian">
    <div class="sy-yemiantoubu">
      <h2 class="sy-yemianbiaoti">联盟链与港口节点监控</h2>
    </div>

    <!-- 全网状态横幅 -->
    <el-alert
      v-if="cuowuTishi"
      :title="cuowuTishi"
      type="error"
      show-icon
      :closable="false"
      class="sy-jianju-shang sy-jianju-xia"
    />
    <el-alert
      v-else
      :title="zhuangtaiHengfuWenben"
      :type="quanwangYizhi ? 'success' : 'warning'"
      show-icon
      :closable="false"
      class="sy-jianju-shang sy-jianju-xia"
    />

    <!-- 概览统计（增强版保留） -->
    <el-row :gutter="16" class="gailan">
      <el-col :span="8">
        <el-card shadow="never">
          <div class="tongjiNeirong">
            <div class="tubiao" style="background:#e8f3ff;color:#409eff">⚙</div>
            <div><div class="shu">{{ zaixianShu }} / {{ jiedianLiebiao.length }}</div><div class="biaoqian">在线节点</div></div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never">
          <div class="tongjiNeirong">
            <div class="tubiao" :style="quanwangYizhi ? 'background:#f0f9eb;color:#67c23a' : 'background:#fef0f0;color:#f56c6c'">🔗</div>
            <div><div class="shu">{{ quanwangYizhi ? '一致' : '不一致' }}</div><div class="biaoqian">全网哈希一致性</div></div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="never">
          <div class="tongjiNeirong">
            <div class="tubiao" style="background:#fdf6ec;color:#e6a23c">🕐</div>
            <div><div class="shu">{{ zuihouShuaxin || '-' }}</div><div class="biaoqian">最后刷新</div></div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 三节点精致卡片（新组件） -->
    <JiedianKapianZu
      :jiedian-liebiao="jiedianLiebiao"
      :tongbu-zhong-juese="tongbuZhongJuese"
      @tongbu="chuliJiedianTongbu"
    />

    <!-- 风险告警区：正常绿 / 待核实黄 / 异常红（增强版保留） -->
    <el-card shadow="never" class="ka fengxianKa">
      <template #header>
        <div class="kaTou">
          <span class="biaoti">⚠ 风险告警 <span class="yujingZong">{{ yujingLiebiao.length }} 条</span></span>
          <el-button size="small" :loading="jianceZhong" @click="jianceZhenshi">链上实时检测</el-button>
        </div>
      </template>
      <div class="sanjiTongji">
        <div class="sanjiPian zhengchang"><span class="dian"></span> 正常 <b>{{ sanjiTongji.zhengchang }}</b></div>
        <div class="sanjiPian daishishi"><span class="dian"></span> 待核实 <b>{{ sanjiTongji.daishishi }}</b></div>
        <div class="sanjiPian yichang"><span class="dian"></span> 异常 <b>{{ sanjiTongji.yichang }}</b></div>
      </div>
      <div class="yujingLie">
        <div v-for="x in yujingLiebiao" :key="x.id || x.leixing" class="yujingXiang" :class="'sj-' + (x.sanji?.lei || 'zhengchang')">
          <div class="yujingTou">
            <span class="dengjiBiao" :style="{ background: sanjiSei(x.sanji?.lei) }">{{ x.sanji?.wen || '待核实' }}</span>
            <span class="yujingLeixing">{{ x.leixing }}</span>
            <span class="yujingGuize">{{ x.guize }}</span>
            <span class="yujingShijian">{{ x.shijian }}</span>
          </div>
          <div class="yujingYuan">{{ x.yan }}</div>
        </div>
      </div>
    </el-card>

    <!-- 区块链账本浏览器（新组件） -->
    <QukuaiLiulanqi
      :qukuai-liebiao="qukuaiLiebiao"
      :laiyuan-mingcheng="laiyuanMingcheng"
      :lian-youxiao="lianYouxiao"
      :jiazai-zhong="jiazaiZhong"
      class="ka"
    />
  </div>
</template>

<style scoped>
.yemian { padding: 2px; }
.gailan { margin-bottom: 16px; }
.tongjiNeirong { display: flex; align-items: center; gap: 14px; }
.tubiao { width: 52px; height: 52px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; }
.shu { font-size: 20px; font-weight: 700; color: var(--sy-zhuzi); }
.biaoqian { font-size: 12px; color: var(--sy-cizi); margin-top: 2px; }
.ka { margin-bottom: 16px; }
.kaTou { display: flex; justify-content: space-between; align-items: center; }
.biaoti { font-weight: 600; }

/* 风险告警区 */
.fengxianKa { border-left: 3px solid #e6a23c; }
.yujingZong { font-size: 11px; font-weight: 500; color: #e6a23c; margin-left: 6px; }
.sanjiTongji { display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.sanjiPian { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 8px; font-size: 12px; background: var(--sy-kapian-beijing, #f5f7fa); }
.sanjiPian .dian { width: 8px; height: 8px; border-radius: 50%; }
.sanjiPian b { font-size: 14px; }
.sanjiPian.zhengchang { color: #2e9e5b; } .sanjiPian.zhengchang .dian { background: #2e9e5b; }
.sanjiPian.daishishi { color: #e6a23c; } .sanjiPian.daishishi .dian { background: #e6a23c; }
.sanjiPian.yichang { color: #f56c6c; } .sanjiPian.yichang .dian { background: #f56c6c; }
.yujingLie { display: flex; flex-direction: column; gap: 8px; }
.yujingXiang { padding: 10px 12px; border-radius: 8px; border: 1px solid var(--sy-biankuang, #ebeef5); border-left-width: 3px; background: var(--sy-kapian-beijing, #fff); }
.yujingXiang.sj-zhengchang { border-left-color: #2e9e5b; }
.yujingXiang.sj-daishishi { border-left-color: #e6a23c; }
.yujingXiang.sj-yichang { border-left-color: #f56c6c; }
.yujingTou { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dengjiBiao { color: #fff; font-size: 10px; padding: 2px 8px; border-radius: 10px; }
.yujingLeixing { font-weight: 600; font-size: 13px; }
.yujingGuize { font-size: 10px; color: var(--sy-cizi); border: 1px solid var(--sy-biankuang, #ebeef5); padding: 1px 5px; border-radius: 4px; }
.yujingShijian { margin-left: auto; font-size: 10px; color: var(--sy-cizi); }
.yujingYuan { font-size: 12px; color: var(--sy-cizi); margin-top: 6px; line-height: 1.5; }
</style>
