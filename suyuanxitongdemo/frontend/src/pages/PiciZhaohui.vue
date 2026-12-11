<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Warning, Location, Document, Search, RefreshRight, Download } from '@element-plus/icons-vue'
import { huoquShangpinLiebiao } from '../api/shangpinApi.js'
import { huoquQukuaiLiebiao } from '../api/jiedianApi.js'
import { chaxunSuyuanShijianzhou } from '../api/suyuanApi.js'
import {
  huoquPiciLieBiao,
  fenxiPiciZhaohui,
  shengchengZhaoHuiDanHao,
} from '../components/gongju/syPiciZhaohui.js'
import { syGeshihuaShijian } from '../components/gongju/syGeshihua.js'

const piciLieBiao = ref([])          // 可选批次
const xuanzhongPici = ref('')        // 当前选中批次
const shangpinLiebiao = ref([])      // 商品档案
const qukuaiLiebiao = ref([])        // 链上账本
const fenxiJieguo = ref(null)        // 召回分析报告
const fenxiZhong = ref(false)
const dingdanFiltr = ref('全部')     // 订单状态筛选

const dingdanXuanxiang = ['全部', '待签收', '已签收']

const guolvDingdan = computed(() => {
  const jg = fenxiJieguo.value
  if (!jg) return []
  if (dingdanFiltr.value === '全部') return jg.dingdanLiebiao
  return jg.dingdanLiebiao.filter((d) => d.zhuangtai === dingdanFiltr.value)
})

const zhaoHuiDanHao = computed(() =>
  fenxiJieguo.value ? shengchengZhaoHuiDanHao(fenxiJieguo.value.piciHao, fenxiJieguo.value.shengchengShijian) : '',
)

async function jiazaiJichuShuju() {
  try {
    // 一次拉足商品档案与账本；未知溯源码的时间轴仅在账本为空时兜底
    const [spJieguo, qk] = await Promise.all([
      huoquShangpinLiebiao(),
      huoquQukuaiLiebiao(),
    ])
    shangpinLiebiao.value = spJieguo.shuju || []
    qukuaiLiebiao.value = qk.qukuaiLiebiao || qk.shuju || []
    piciLieBiao.value = huoquPiciLieBiao(shangpinLiebiao.value)
    if (!xuanzhongPici.value && piciLieBiao.value.length) {
      xuanzhongPici.value = piciLieBiao.value[0].piciHao
    }
  } catch (err) {
    ElMessage.error(`基础数据加载失败：${err.message}`)
  }
}

async function zhixingFenxi() {
  if (!xuanzhongPici.value) {
    ElMessage.warning('请先选择问题批次')
    return
  }
  fenxiZhong.value = true
  try {
    // 账本为空时，逐溯源码拉取时间轴作为兜底来源
    let shijianzhou = []
    if (!qukuaiLiebiao.value.length) {
      const zu = huoquPiciLieBiao(shangpinLiebiao.value).find((x) => x.piciHao === xuanzhongPici.value)
      const mas = (zu?.shangpinLiebiao || []).map((sp) => sp.suyuanMa).filter(Boolean)
      const jieguoLiebiao = await Promise.all(mas.map((ma) => chaxunSuyuanShijianzhou(ma).catch(() => null)))
      shijianzhou = jieguoLiebiao.filter(Boolean).flatMap((r) => r.shijianzhou || [])
    }
    const jg = fenxiPiciZhaohui(xuanzhongPici.value, {
      shangpinLiebiao: shangpinLiebiao.value,
      qukuaiLiebiao: qukuaiLiebiao.value,
      shijianzhou,
    })
    if (!jg) {
      ElMessage.warning('该批次暂无商品档案')
      fenxiJieguo.value = null
      return
    }
    fenxiJieguo.value = jg
    dingdanFiltr.value = '全部'
    ElMessage.success(`召回分析完成：涉及 ${jg.yingxiang.cangKuShu} 个仓库节点 · ${jg.yingxiang.dingdanShu} 笔关联订单`)
  } catch (err) {
    ElMessage.error(`召回分析失败：${err.message}`)
  } finally {
    fenxiZhong.value = false
  }
}

function daochuZhaoHuiDan() {
  const jg = fenxiJieguo.value
  if (!jg) return
  const hang = [
    '自贸港跨境商品批次召回单',
    '========================================',
    `召回单号：${zhaoHuiDanHao.value}`,
    `批次号：${jg.piciHao}`,
    `商品：${jg.shangpinXinxi.mingcheng}（${jg.shangpinXinxi.yuanchandi} · ${jg.shangpinXinxi.guige}）`,
    `影响面：${jg.yingxiang.suyuanShu} 个溯源码 / ${jg.yingxiang.cangKuShu} 个仓库节点 / ${jg.yingxiang.dingdanShu} 笔订单 / ${jg.yingxiang.shuliang} 件`,
    '',
    '一、链上流向仓库节点',
    ...jg.cangKuLiebiao.map((c, i) => `  ${i + 1}. ${c.didian} — ${c.huanjieMingcheng}（区块 #${c.qukuaiSuoyin ?? '-'}，哈希 ${c.qukuaiHash || '-'}）`),
    '',
    '二、关联订单（演示关联数据，非链上原始记录）',
    ...jg.dingdanLiebiao.map((d, i) => `  ${i + 1}. ${d.dingdanHao} | ${d.jingxiaoshang} | ${d.quyu} | ${d.shuliang} 件 | ${d.zhuangtai}`),
    '',
    '说明：仓库节点与流转环节来自链上真实记录，可凭区块哈希复核；订单为按溯源码派生的演示关联数据。',
    `生成时间：${new Date(jg.shengchengShijian).toLocaleString('zh-CN', { hour12: false })}`,
  ].join('\n')
  const blob = new Blob([hang], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `召回单_${jg.piciHao}.txt`
  a.click()
  URL.revokeObjectURL(url)
  ElMessage.success('召回单已导出')
}

onMounted(jiazaiJichuShuju)
</script>

<template>
  <div class="zhaohui yemian sy-yemian">
    <div class="sy-yemiantoubu">
      <h2 class="sy-yemianbiaoti">跨境商品批次召回</h2>
    </div>

    <!-- 创新点说明 -->
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="chuangxinTiao"
      title="创新点：把溯源记录用于批次追踪和召回，提升跨境商品问题处理效率"
      description="一旦某批次出现质量问题，以批次号为入口回溯链上流转记录，快速定位流向哪些仓、关联哪些订单，辅助精准召回。"
    />

    <!-- 批次选择与问题标注 -->
    <el-card shadow="never" class="ka caozuoKa">
      <template #header>
        <div class="kaTou"><span class="biaoti">① 选择问题批次</span></div>
      </template>
      <div class="caozuoHang">
        <div class="xuanzeKuai">
          <label class="ziBiaoqian">批次号</label>
          <el-select v-model="xuanzhongPici" placeholder="请选择问题批次" filterable class="xuanzeKuang">
            <el-option
              v-for="p in piciLieBiao"
              :key="p.piciHao"
              :label="`${p.piciHao} · ${p.shangpinMingcheng || '跨境商品'}`"
              :value="p.piciHao"
            />
          </el-select>
        </div>
        <div v-if="xuanzhongPici" class="piciBiaoqian">
          <el-tag type="danger" effect="dark" size="small"><el-icon><Warning /></el-icon> 问题批次</el-tag>
          <span class="piciHaoWen">{{ xuanzhongPici }}</span>
        </div>
        <el-button type="primary" :loading="fenxiZhong" :icon="Search" @click="zhixingFenxi">
          一键召回分析
        </el-button>
      </div>
      <div class="shuomingXiao">
        <el-icon><Document /></el-icon>
        批次号来自商品档案，流转地点来自链上真实区块；后端暂无订单表，订单清单为演示关联数据。
      </div>
    </el-card>

    <template v-if="fenxiJieguo">
      <!-- 影响面统计 -->
      <el-card shadow="never" class="ka">
        <template #header>
          <div class="kaTou">
            <span class="biaoti">② 召回影响面 <span class="fuji">召回单 {{ zhaoHuiDanHao }}</span></span>
            <el-button size="small" :icon="Download" @click="daochuZhaoHuiDan">导出召回单</el-button>
          </div>
        </template>
        <div class="tongjiWangge">
          <div class="tongjiGe">
            <div class="geShu">{{ fenxiJieguo.yingxiang.suyuanShu }}</div>
            <div class="geBiaoqian">涉及溯源码</div>
          </div>
          <div class="tongjiGe zhu">
            <div class="geShu">{{ fenxiJieguo.yingxiang.cangKuShu }}</div>
            <div class="geBiaoqian">流向仓库节点</div>
          </div>
          <div class="tongjiGe">
            <div class="geShu">{{ fenxiJieguo.yingxiang.dingdanShu }}</div>
            <div class="geBiaoqian">关联订单（演示）</div>
          </div>
          <div class="tongjiGe">
            <div class="geShu">{{ fenxiJieguo.yingxiang.shuliang }}</div>
            <div class="geBiaoqian">影响件数</div>
          </div>
        </div>
        <div class="shangpinZhaiyao">
          <el-tag size="small" type="info">商品</el-tag>
          {{ fenxiJieguo.shangpinXinxi.mingcheng }}
          <span class="jianju">·</span> 原产地 {{ fenxiJieguo.shangpinXinxi.yuanchandi }}
          <span class="jianju">·</span> 规格 {{ fenxiJieguo.shangpinXinxi.guige }}
        </div>
      </el-card>

      <!-- 链上流向仓库 + 流转链路 -->
      <el-card shadow="never" class="ka">
        <template #header>
          <div class="kaTou">
            <span class="biaoti">③ 链上流向仓库节点 <span class="fuji">来自真实区块，可凭哈希复核</span></span>
          </div>
        </template>
        <div class="lianLu">
          <div v-for="(bu, i) in fenxiJieguo.lianLu" :key="i" class="lianLuBu">
            <div class="buHuan">
              <span class="buHao">{{ bu.bu }}</span>
              <div class="buNeirong">
                <div class="buBiaoti">{{ bu.huanjieMingcheng }}</div>
                <div class="buDiDian"><el-icon><Location /></el-icon> {{ bu.didian }}</div>
                <div class="buZhengju">
                  区块 {{ bu.qukuaiDuan }} · 哈希 {{ bu.qukuaiHashDuan }} · 溯源码 {{ bu.suyuanMa }}
                </div>
              </div>
            </div>
            <div v-if="i < fenxiJieguo.lianLu.length - 1" class="lianXian"></div>
          </div>
        </div>
        <div v-if="!fenxiJieguo.lianLu.length" class="kong">
          该批次暂无带地点的链上流转记录
        </div>
      </el-card>

      <!-- 关联订单 -->
      <el-card shadow="never" class="ka">
        <template #header>
          <div class="kaTou">
            <span class="biaoti">④ 关联订单清单
              <el-tag type="warning" size="small" effect="plain">演示关联数据</el-tag>
            </span>
            <el-radio-group v-model="dingdanFiltr" size="small">
              <el-radio-button v-for="x in dingdanXuanxiang" :key="x" :value="x">{{ x }}</el-radio-button>
            </el-radio-group>
          </div>
        </template>
        <el-table :data="guolvDingdan" border stripe size="small" class="dingdanBiao" row-key="dingdanHao">
          <el-table-column label="订单号" min-width="180">
            <template #default="{ row }"><span class="dingdanHao sy-dengkuan">{{ row.dingdanHao }}</span></template>
          </el-table-column>
          <el-table-column label="溯源码" min-width="150">
            <template #default="{ row }"><span class="sy-dengkuan">{{ row.suyuanMa }}</span></template>
          </el-table-column>
          <el-table-column label="经销商 / 区域" min-width="220">
            <template #default="{ row }">
              <div>{{ row.jingxiaoshang }}</div>
              <div class="quyuWen">{{ row.quyu }}</div>
            </template>
          </el-table-column>
          <el-table-column label="件数" width="80" align="center" prop="shuliang" />
          <el-table-column label="下单时间" width="120">
            <template #default="{ row }"><span class="sy-shuzidenkuan">{{ row.xiadanShijian }}</span></template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="row.zhuangtai === '待签收' ? 'warning' : 'success'" size="small">{{ row.zhuangtai }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
        <div class="biaoDiZhu">
          <el-icon><Warning /></el-icon>
          订单为按溯源码派生的演示关联数据（链上暂无订单表）；仓库节点与流转环节均来自链上真实记录。
        </div>
      </el-card>
    </template>

    <!-- 空态 -->
    <el-card v-else shadow="never" class="ka kongTai">
      <div class="kongNei">
        <el-icon class="kongTuBiao"><RefreshRight /></el-icon>
        <div class="kongBiaoti">选择批次后点击「一键召回分析」</div>
        <div class="kongShuoming">系统将回溯链上流转记录，定位流向仓库并生成召回影响面</div>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.zhaohui { padding: 2px; }
.chuangxinTiao { margin-bottom: 16px; }
.ka { margin-bottom: 16px; }
.kaTou { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.biaoti { font-weight: 600; }
.fuji { font-size: 11px; font-weight: 400; color: var(--sy-cizi); margin-left: 8px; }

/* 选择区 */
.caozuoHang { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.xuanzeKuai { display: flex; align-items: center; gap: 8px; }
.ziBiaoqian { font-size: 12px; color: var(--sy-cizi); white-space: nowrap; }
.xuanzeKuang { width: 300px; }
.piciBiaoqian { display: flex; align-items: center; gap: 8px; }
.piciBiaoqian .el-tag { display: inline-flex; align-items: center; gap: 4px; }
.piciHaoWen { font-family: ui-monospace, Menlo, Consolas, monospace; font-weight: 600; color: var(--sy-hong, #f56c6c); font-size: 13px; }
.shuomingXiao { margin-top: 12px; display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--sy-cizi); }

/* 统计 */
.tongjiWangge { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.tongjiGe { padding: 18px; border-radius: 12px; text-align: center; background: var(--sy-kapian-beijing, #f5f7fa); border: 1px solid var(--sy-jiashi-biankuang); }
.tongjiGe.zhu { background: linear-gradient(135deg, rgba(var(--sy-zhu-rgb), 0.14), rgba(var(--sy-qing-rgb), 0.1)); border-color: rgba(var(--sy-zhu-rgb), 0.35); }
.geShu { font-size: 30px; font-weight: 700; color: var(--sy-zhuzi); line-height: 1.2; }
.tongjiGe.zhu .geShu { color: var(--sy-jiashi-lan); }
.geBiaoqian { margin-top: 6px; font-size: 12px; color: var(--sy-cizi); }
.shangpinZhaiyao { margin-top: 14px; padding: 10px 12px; border-radius: 8px; background: var(--sy-kapian-beijing, #f5f7fa); font-size: 12px; color: var(--sy-zhuzi); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.jianju { color: var(--sy-cizi); }

/* 流转链路 */
.lianLu { display: flex; flex-direction: column; align-items: flex-start; }
.lianLuBu { display: flex; flex-direction: column; align-items: flex-start; width: 100%; }
.buHuan { display: flex; align-items: flex-start; gap: 14px; width: 100%; }
.buHao { flex-shrink: 0; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, var(--sy-jiashi-lan), var(--sy-jiashi-qing)); color: #fff; font-weight: 700; font-size: 13px; }
.buNeirong { flex: 1; padding: 4px 0 12px; }
.buBiaoti { font-weight: 600; font-size: 14px; color: var(--sy-zhuzi); }
.buDiDian { margin-top: 4px; display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--sy-jiashi-qing); }
.buZhengju { margin-top: 4px; font-size: 11px; color: var(--sy-cizi); font-family: ui-monospace, Menlo, Consolas, monospace; }
.lianXian { width: 2px; height: 18px; margin-left: 14px; background: repeating-linear-gradient(180deg, var(--sy-jiashi-qing) 0, var(--sy-jiashi-qing) 4px, transparent 4px, transparent 8px); }
.kong { padding: 24px; text-align: center; color: var(--sy-cizi); font-size: 12px; }

/* 订单表 */
.dingdanHao { font-weight: 600; color: var(--sy-jiashi-lan); font-size: 12px; }
.quyuWen { font-size: 11px; color: var(--sy-cizi); margin-top: 2px; }
.biaoDiZhu { margin-top: 12px; display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--sy-cizi); }

/* 空态 */
.kongTai { min-height: 260px; display: flex; align-items: center; justify-content: center; }
.kongNei { text-align: center; padding: 40px 20px; }
.kongTuBiao { font-size: 44px; color: var(--sy-jiashi-lan); opacity: 0.6; }
.kongBiaoti { margin-top: 12px; font-size: 15px; font-weight: 600; color: var(--sy-zhuzi); }
.kongShuoming { margin-top: 6px; font-size: 12px; color: var(--sy-cizi); }

@media (max-width: 900px) {
  .tongjiWangge { grid-template-columns: repeat(2, 1fr); }
  .xuanzeKuang { width: 100%; }
}
</style>
