<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { huoquJiedianZhuangtai, chufaJiedianTongbu, huoquQukuaiLiebiao } from '../api/jiedianApi.js'
import { syDuanHaxi } from '../components/gongju/syGeshihua.js'
import { syQuanwangShuaxinXinhao, syQuanwangShuaxinZhong } from '../components/gongju/syShuaxinTongzhi.js'
import { jianceFengxian, SANJI_DENGJI, daoSanji } from '../components/gongju/syFengxianJiancha.js'

const jiedianLiebiao = ref([])
const quanwangYizhi = ref(false)
const jiazaiZhong = ref(false)
const zuihouShuaxin = ref('')
const tongbuZhong = ref('')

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
    const jieguo = await huoquQukuaiLiebiao()
    const liebiao = jieguo.qukuaiLiebiao || jieguo.shuju || []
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

const zaixianShu = computed(() => jiedianLiebiao.value.filter((j) => j.zaixian).length)

async function jiazaiZhuangtai() {
  jiazaiZhong.value = true
  try {
    const jieguo = await huoquJiedianZhuangtai()
    jiedianLiebiao.value = jieguo.jiedianLiebiao || []
    quanwangYizhi.value = jieguo.quanwangYizhi
    zuihouShuaxin.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  } catch (err) {
    ElMessage.error(err.message)
  } finally {
    jiazaiZhong.value = false
  }
}

async function tongbu(juese) {
  tongbuZhong.value = juese
  try {
    const jieguo = await chufaJiedianTongbu(juese)
    ElMessage.success(jieguo.xiaoxi || '已触发同步')
    setTimeout(jiazaiZhuangtai, 1500)
  } catch (err) {
    ElMessage.error(err.message)
  } finally {
    tongbuZhong.value = ''
  }
}

// 监听侧边栏刷新信号
watch(syQuanwangShuaxinXinhao, async () => {
  syQuanwangShuaxinZhong.value = true
  await jiazaiZhuangtai()
  syQuanwangShuaxinZhong.value = false
})

onMounted(() => {
  jiazaiZhuangtai()
  yujingLiebiao.value = SHILI_YUJING
})
</script>

<template>
  <div class="yemian">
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

    <!-- 风险告警区：正常绿 / 待核实黄 / 异常红 -->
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

    <el-card shadow="never" class="ka">
      <template #header>
        <div class="kaTou">
          <span class="biaoti">自贸港三节点实时巡检</span>
          <el-button type="primary" size="small" :loading="jiazaiZhong" @click="jiazaiZhuangtai">刷新状态</el-button>
        </div>
      </template>
      <el-alert v-if="quanwangYizhi" title="全网账本一致：三节点在线、哈希相同、整链校验通过" type="success" :closable="false" show-icon style="margin-bottom:16px" />
      <el-alert v-else title="全网账本尚未一致，请检查离线节点或触发同步" type="warning" :closable="false" show-icon style="margin-bottom:16px" />
      <el-row :gutter="16">
        <el-col v-for="jiedian in jiedianLiebiao" :key="jiedian.juese" :span="8">
          <el-card shadow="hover" class="jiedianKa">
            <div class="jiedianTou">
              <span class="mingcheng">{{ jiedian.mingcheng }}</span>
              <el-tag :type="jiedian.zaixian ? 'success' : 'danger'" effect="dark" size="small">
                {{ jiedian.zaixian ? '在线' : '离线' }}
              </el-tag>
            </div>
            <div class="xinxiHang"><span>角色标识</span><code>{{ jiedian.juese }}</code></div>
            <div class="xinxiHang"><span>API 地址</span><code>{{ jiedian.apiDizhi }}</code></div>
            <div class="xinxiHang"><span>P2P 端口</span><span>{{ jiedian.p2pPort || '-' }}</span></div>
            <div class="xinxiHang"><span>邻居节点</span><span>{{ jiedian.peerCount ?? '-' }} 个</span></div>
            <div class="xinxiHang"><span>区块高度</span><el-tag type="info" size="small">{{ jiedian.blockCount ?? '-' }}</el-tag></div>
            <div class="xinxiHang">
              <span>账本校验</span>
              <el-tag :type="jiedian.valid ? 'success' : 'danger'" size="small">{{ jiedian.valid ? '通过' : '失败' }}</el-tag>
            </div>
            <div class="xinxiHang">
              <span>最新哈希</span>
              <span class="hash" :title="jiedian.latestHash">{{ syDuanHaxi(jiedian.latestHash) }}</span>
            </div>
            <div class="xinxiHang" v-if="jiedian.jiaoyanYuanyin && !jiedian.valid">
              <span>异常原因</span><span class="cuowu">{{ jiedian.jiaoyanYuanyin }}</span>
            </div>
            <el-button type="warning" size="small" style="width:100%;margin-top:12px"
              :loading="tongbuZhong === jiedian.juese" :disabled="!jiedian.zaixian"
              @click="tongbu(jiedian.juese)">触发该节点同步</el-button>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<style scoped>
.yemian { padding: 2px; }
.gailan { margin-bottom: 16px; }
.tongjiNeirong { display: flex; align-items: center; gap: 14px; }
.tubiao { width: 52px; height: 52px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; }
.shu { font-size: 20px; font-weight: 700; color: #303133; }
.biaoqian { font-size: 12px; color: #909399; margin-top: 2px; }
.ka { margin-bottom: 16px; }
.kaTou { display: flex; justify-content: space-between; align-items: center; }
.biaoti { font-weight: 600; }
.jiedianKa { margin-top: 8px; }
.jiedianTou { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.mingcheng { font-weight: 600; font-size: 15px; }
.xinxiHang { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; border-bottom: 1px solid #f0f0f0; font-size: 12px; }
.xinxiHang > span:first-child { color: #909399; }
code { background: #f5f7fa; padding: 2px 5px; border-radius: 4px; font-size: 11px; }
.hash { font-family: monospace; color: #409eff; font-size: 11px; }
.cuowu { color: #f56c6c; font-size: 11px; }

/* 风险告警区 */
.fengxianKa { border-left: 3px solid #e6a23c; }
.yujingZong { font-size: 11px; font-weight: 500; color: #e6a23c; margin-left: 6px; }
.sanjiTongji { display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
.sanjiPian { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 8px; font-size: 12px; background: #f5f7fa; }
.sanjiPian .dian { width: 8px; height: 8px; border-radius: 50%; }
.sanjiPian b { font-size: 14px; }
.sanjiPian.zhengchang { color: #2e9e5b; } .sanjiPian.zhengchang .dian { background: #2e9e5b; }
.sanjiPian.daishishi { color: #e6a23c; } .sanjiPian.daishishi .dian { background: #e6a23c; }
.sanjiPian.yichang { color: #f56c6c; } .sanjiPian.yichang .dian { background: #f56c6c; }
.yujingLie { display: flex; flex-direction: column; gap: 8px; }
.yujingXiang { padding: 10px 12px; border-radius: 8px; border: 1px solid #ebeef5; border-left-width: 3px; background: #fff; }
.yujingXiang.sj-zhengchang { border-left-color: #2e9e5b; }
.yujingXiang.sj-daishishi { border-left-color: #e6a23c; }
.yujingXiang.sj-yichang { border-left-color: #f56c6c; }
.yujingTou { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dengjiBiao { color: #fff; font-size: 10px; padding: 2px 8px; border-radius: 10px; }
.yujingLeixing { font-weight: 600; font-size: 13px; }
.yujingGuize { font-size: 10px; color: #909399; border: 1px solid #ebeef5; padding: 1px 5px; border-radius: 4px; }
.yujingShijian { margin-left: auto; font-size: 10px; color: #c0c4cc; }
.yujingYuan { font-size: 12px; color: #606266; margin-top: 6px; line-height: 1.5; }
</style>
