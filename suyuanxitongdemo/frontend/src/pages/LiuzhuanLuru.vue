<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { huoquShangpinLiebiao, chuangjianShangpinDangan } from '../api/shangpinApi.js'
import { tijiaoSuyuanShijian } from '../api/suyuanApi.js'
import { huoquDanzhengLiebiao, shangchuanDanzhengWenjian, pinjieXiazaiDizhi } from '../api/danzhengApi.js'
import { huoquQukuaiLiebiao } from '../api/jiedianApi.js'
import { huanjieMingchengZidian, jueseXuanxiangLiebiao, syHuoquJuesePeizhi } from '../peizhi/jueseZidian.js'
import { syDuanHaxi, syGeshihuaWenjianDaxiao, syGeshihuaShijian } from '../components/gongju/syGeshihua.js'

// 商品建档
const jiandangDuihuakuang = ref(false)
const jiandangBiaodan = ref({ shangpinBianma: '', shangpinMingcheng: '', yuanchandi: '', guige: '', piciHao: '', suyuanMa: '' })
const jiandangZhong = ref(false)

// 流转录入
const suyuanMa = ref('')
const caozuoJuese = ref('gongyingshang')
const huanjie = ref('chuchang_beian')
const didian = ref('')
const beizhu = ref('')
const shanglianZhong = ref(false)
const shanglianJieguo = ref(null)

const dangqianJuese = computed(() => syHuoquJuesePeizhi(caozuoJuese.value))
const huanjieXuanxiang = computed(() => (dangqianJuese.value?.yunxuHuanjie || []).map((h) => ({ value: h, label: huanjieMingchengZidian[h] || h })))
const didianTishi = computed(() => dangqianJuese.value?.morenDidian || '')

function jueseBianhua() {
  didian.value = didianTishi.value
  const xuanxiang = huanjieXuanxiang.value
  if (xuanxiang.length && !xuanxiang.some((x) => x.value === huanjie.value)) {
    huanjie.value = xuanxiang[0].value
  }
}

// 单证存证
const danzhengWenjian = ref(null)
const danzhengZhong = ref(false)
const danzhengLiebiao = ref([])

// 区块账本
const qukuaiLiebiao = ref([])
const qukuaiLaiyuan = ref('')

const shangpinLiebiao = ref([])

async function jiazaiShuju() {
  try { shangpinLiebiao.value = (await huoquShangpinLiebiao()).shuju || [] } catch (err) { console.warn(err.message) }
  try { danzhengLiebiao.value = (await huoquDanzhengLiebiao()).shuju || [] } catch (err) { console.warn(err.message) }
  try {
    const jieguo = await huoquQukuaiLiebiao()
    qukuaiLiebiao.value = [...(jieguo.qukuaiLiebiao || [])].reverse()
    qukuaiLaiyuan.value = jieguo.laiyuanMingcheng || ''
  } catch (err) { console.warn(err.message) }
}

async function tijiaoJianDang() {
  if (!jiandangBiaodan.value.shangpinBianma || !jiandangBiaodan.value.shangpinMingcheng) {
    ElMessage.warning('商品编码和商品名称为必填项')
    return
  }
  jiandangZhong.value = true
  try {
    const jieguo = await chuangjianShangpinDangan(jiandangBiaodan.value)
    ElMessage.success(`建档成功，溯源码：${jieguo.shuju.suyuanMa}`)
    suyuanMa.value = jieguo.shuju.suyuanMa
    jiandangDuihuakuang.value = false
    jiandangBiaodan.value = { shangpinBianma: '', shangpinMingcheng: '', yuanchandi: '', guige: '', piciHao: '', suyuanMa: '' }
    await jiazaiShuju()
  } catch (err) { ElMessage.error(err.message) } finally { jiandangZhong.value = false }
}

async function tijiaoShanglian() {
  if (!suyuanMa.value.trim() || !didian.value.trim()) {
    ElMessage.warning('溯源码和操作地点为必填项')
    return
  }
  shanglianZhong.value = true
  shanglianJieguo.value = null
  try {
    shanglianJieguo.value = await tijiaoSuyuanShijian({
      suyuanMa: suyuanMa.value.trim(),
      caozuoJuese: caozuoJuese.value,
      huanjie: huanjie.value,
      didian: didian.value.trim(),
      beizhu: beizhu.value.trim(),
    })
    ElMessage.success(`上链成功！区块 #${shanglianJieguo.value.qukuai?.index}`)
    beizhu.value = ''
    jiazaiShuju()
  } catch (err) { ElMessage.error(err.message) } finally { shanglianZhong.value = false }
}

async function shangchuanDan() {
  if (!danzhengWenjian.value) { ElMessage.warning('请先选择单证文件'); return }
  danzhengZhong.value = true
  try {
    const jieguo = await shangchuanDanzhengWenjian(danzhengWenjian.value)
    ElMessage.success(`单证存证成功，SHA-256：${jieguo.shuju?.danzhengHash?.slice(0, 16)}...`)
    danzhengWenjian.value = null
    await jiazaiShuju()
  } catch (err) { ElMessage.error(err.message) } finally { danzhengZhong.value = false }
}

onMounted(() => {
  jiazaiShuju()
  didian.value = didianTishi.value
})
</script>

<template>
  <div class="yemian">
    <el-card shadow="never" class="ka">
      <template #header>
        <div class="kaTou">
          <span class="biaoti">跨境流转事件上链</span>
          <el-button type="primary" size="small" @click="jiandangDuihuakuang = true">商品建档</el-button>
        </div>
      </template>
      <el-form label-width="100px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="溯源码" required>
              <el-select v-model="suyuanMa" filterable clearable allow-create placeholder="输入或选择溯源码" style="width:100%">
                <el-option v-for="item in shangpinLiebiao" :key="item.suyuanMa" :label="`${item.suyuanMa} - ${item.shangpinMingcheng}`" :value="item.suyuanMa" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="操作角色">
              <el-select v-model="caozuoJuese" @change="jueseBianhua" style="width:100%">
                <el-option v-for="item in jueseXuanxiangLiebiao" :key="item.juese" :label="`${item.mingcheng}（${item.jiedianShuoming}）`" :value="item.juese" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="流转环节">
              <el-select v-model="huanjie" style="width:100%">
                <el-option v-for="item in huanjieXuanxiang" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="操作地点" required>
              <el-input v-model="didian" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="beizhu" placeholder="选填，流转说明" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="shanglianZhong" @click="tijiaoShanglian">签名并上链</el-button>
        </el-form-item>
      </el-form>
      <el-alert v-if="shanglianJieguo" :title="shanglianJieguo.xiaoxi" type="success" :closable="false" show-icon>
        <template #default>上链节点：{{ shanglianJieguo.shanglianJiedian }} ｜ 区块 #{{ shanglianJieguo.qukuai?.index }} ｜ 哈希 {{ syDuanHaxi(shanglianJieguo.qukuai?.hash) }}</template>
      </el-alert>
    </el-card>

    <el-card shadow="never" class="ka">
      <template #header><span class="biaoti">电子单证存证</span></template>
      <el-upload :auto-upload="false" :limit="1" accept=".pdf,.doc,.docx,.jpg,.png,.txt" :on-change="(f) => danzhengWenjian = f.raw">
        <el-button type="primary">选择单证文件</el-button>
      </el-upload>
      <div class="tishi">上传后系统计算 SHA-256 指纹存证（最大 10MB）。</div>
      <el-button type="success" :loading="danzhengZhong" @click="shangchuanDan" style="margin-top:8px">上传并存证</el-button>
      <el-table :data="danzhengLiebiao" size="small" style="margin-top:14px" v-if="danzhengLiebiao.length">
        <el-table-column prop="danzhengMingcheng" label="单证名称" min-width="140" />
        <el-table-column prop="danzhengHash" label="SHA-256 指纹" min-width="180">
          <template #default="s"><span class="hash" :title="s.row.danzhengHash">{{ syDuanHaxi(s.row.danzhengHash, 12, 10) }}</span></template>
        </el-table-column>
        <el-table-column prop="wenjianDaxiao" label="大小" width="90">
          <template #default="s">{{ syGeshihuaWenjianDaxiao(s.row.wenjianDaxiao) }}</template>
        </el-table-column>
        <el-table-column prop="shangchuanShijian" label="上传时间" width="170">
          <template #default="s">{{ s.row.shangchuanShijian?.replace('T',' ').slice(0,19) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="90">
          <template #default="s"><el-link type="primary" :href="pinjieXiazaiDizhi(s.row.danzhengBianhao)" target="_blank">下载原件</el-link></template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never" class="ka">
      <template #header>
        <div class="kaTou"><span class="biaoti">区块链账本浏览</span><span class="tishi">来源：{{ qukuaiLaiyuan }}</span></div>
      </template>
      <el-table :data="qukuaiLiebiao" size="small" border>
        <el-table-column prop="index" label="高度" width="80" />
        <el-table-column label="环节" min-width="160">
          <template #default="s">{{ s.row.data?.huanjieMingcheng || (s.row.index === 0 ? '创世区块' : '-') }}</template>
        </el-table-column>
        <el-table-column label="溯源码" min-width="150"><template #default="s">{{ s.row.data?.suyuanMa || '-' }}</template></el-table-column>
        <el-table-column label="角色" min-width="120"><template #default="s">{{ syHuoquJuesePeizhi(s.row.data?.caozuoJuese)?.mingcheng || '-' }}</template></el-table-column>
        <el-table-column label="区块哈希" min-width="180"><template #default="s"><span class="hash" :title="s.row.hash">{{ syDuanHaxi(s.row.hash) }}</span></template></el-table-column>
        <el-table-column label="时间" width="170"><template #default="s">{{ syGeshihuaShijian(s.row.timestamp) }}</template></el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="jiandangDuihuakuang" title="新建跨境商品批次档案" width="50%">
      <el-form :model="jiandangBiaodan" label-width="100px">
        <el-form-item label="商品编码" required><el-input v-model="jiandangBiaodan.shangpinBianma" placeholder="如：SP-2026-0001" /></el-form-item>
        <el-form-item label="商品名称" required><el-input v-model="jiandangBiaodan.shangpinMingcheng" /></el-form-item>
        <el-form-item label="原产国"><el-input v-model="jiandangBiaodan.yuanchandi" placeholder="默认：澳大利亚" /></el-form-item>
        <el-form-item label="规格"><el-input v-model="jiandangBiaodan.guige" /></el-form-item>
        <el-form-item label="批次号"><el-input v-model="jiandangBiaodan.piciHao" placeholder="留空自动生成" /></el-form-item>
        <el-form-item label="溯源码"><el-input v-model="jiandangBiaodan.suyuanMa" placeholder="留空自动生成（推荐）" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="jiandangDuihuakuang = false">取消</el-button>
        <el-button type="primary" :loading="jiandangZhong" @click="tijiaoJianDang">确认建档</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.yemian { padding: 2px; }
.ka { margin-bottom: 16px; }
.kaTou { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.biaoti { font-weight: 600; font-size: 15px; }
.tishi { color: #909399; font-size: 12px; }
.hash { font-family: monospace; color: #409eff; font-size: 12px; }
</style>
