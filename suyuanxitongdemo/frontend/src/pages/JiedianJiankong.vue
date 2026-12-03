<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { huoquJiedianZhuangtai, chufaJiedianTongbu } from '../api/jiedianApi.js'
import { syDuanHaxi } from '../components/gongju/syGeshihua.js'
import { syQuanwangShuaxinXinhao, syQuanwangShuaxinZhong } from '../components/gongju/syShuaxinTongzhi.js'

const jiedianLiebiao = ref([])
const quanwangYizhi = ref(false)
const jiazaiZhong = ref(false)
const zuihouShuaxin = ref('')
const tongbuZhong = ref('')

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

onMounted(jiazaiZhuangtai)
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
</style>
