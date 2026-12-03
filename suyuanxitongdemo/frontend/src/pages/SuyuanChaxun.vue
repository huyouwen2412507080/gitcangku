<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { chaxunSuyuanShijianzhou } from '../api/suyuanApi.js'
import { huoquShangpinLiebiao } from '../api/shangpinApi.js'
import { heyanDanzhengWenjian } from '../api/danzhengApi.js'
import { syDuanHaxi, syGeshihuaShijian } from '../components/gongju/syGeshihua.js'

const suyuanMa = ref('')
const jieguo = ref(null)
const jiazaiZhong = ref(false)
const shangpinXuanxiang = ref([])

// 单证验真
const yanzhenDuihuakuang = ref(false)
const yanzhenSuyuanMa = ref('')
const yanzhenWenjian = ref(null)
const yanzhenJieguo = ref(null)
const yanzhenZhong = ref(false)

async function jiazaiShangpin() {
  try { shangpinXuanxiang.value = (await huoquShangpinLiebiao()).shuju || [] } catch (err) { console.warn(err.message) }
}

async function zhixingChaxun() {
  const ma = suyuanMa.value.trim()
  if (!ma) { ElMessage.warning('请输入或选择溯源码'); return }
  jiazaiZhong.value = true
  jieguo.value = null
  try {
    jieguo.value = await chaxunSuyuanShijianzhou(ma)
    ElMessage.success(`查询成功，共 ${jieguo.value.shijianzhou?.length || 0} 条流转记录`)
  } catch (err) { ElMessage.error(err.message) } finally { jiazaiZhong.value = false }
}

function dakaiYanzhen() {
  yanzhenSuyuanMa.value = suyuanMa.value.trim()
  yanzhenJieguo.value = null
  yanzhenWenjian.value = null
  yanzhenDuihuakuang.value = true
}

async function zhixingYanzhen() {
  if (!yanzhenWenjian.value) { ElMessage.warning('请先选择待验真的单证文件'); return }
  yanzhenZhong.value = true
  yanzhenJieguo.value = null
  try {
    yanzhenJieguo.value = await heyanDanzhengWenjian(yanzhenWenjian.value, yanzhenSuyuanMa.value)
  } catch (err) { ElMessage.error(err.message) } finally { yanzhenZhong.value = false }
}

onMounted(jiazaiShangpin)
</script>

<template>
  <div class="yemian">
    <el-card shadow="never" class="ka">
      <template #header><span class="biaoti">跨境商品溯源查询与验真</span></template>
      <el-form :inline="true">
        <el-form-item label="溯源码">
          <el-select v-model="suyuanMa" filterable clearable allow-create placeholder="输入或选择溯源码" style="width:320px">
            <el-option v-for="item in shangpinXuanxiang" :key="item.suyuanMa" :label="`${item.suyuanMa} - ${item.shangpinMingcheng}`" :value="item.suyuanMa" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="jiazaiZhong" @click="zhixingChaxun">查询溯源</el-button>
        </el-form-item>
        <el-form-item><el-button @click="dakaiYanzhen">单证验真</el-button></el-form-item>
      </el-form>
      <div class="tishi">输入溯源码查询全链路跨境流转记录，每条记录均附带角色数字签名验证结果。</div>
    </el-card>

    <template v-if="jieguo">
      <el-row :gutter="16" class="jieguoQu">
        <el-col :span="16">
          <el-card shadow="never">
            <template #header><span class="biaoti">商品档案</span></template>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="溯源码"><el-tag type="primary" effect="dark">{{ jieguo.suyuanMa }}</el-tag></el-descriptions-item>
              <el-descriptions-item label="商品编码">{{ jieguo.shangpinXinxi?.shangpinBianma }}</el-descriptions-item>
              <el-descriptions-item label="商品名称">{{ jieguo.shangpinXinxi?.shangpinMingcheng }}</el-descriptions-item>
              <el-descriptions-item label="原产国">{{ jieguo.shangpinXinxi?.yuanchandi }}</el-descriptions-item>
              <el-descriptions-item label="规格">{{ jieguo.shangpinXinxi?.guige }}</el-descriptions-item>
              <el-descriptions-item label="批次号">{{ jieguo.shangpinXinxi?.piciHao }}</el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card shadow="never">
            <template #header><span class="biaoti">链上状态与统计</span></template>
            <div class="tongjiHang"><span>区块链校验</span><el-tag :type="jieguo.lianZhuangtai?.lianYouxiao ? 'success' : 'danger'" effect="dark">{{ jieguo.lianZhuangtai?.lianYouxiao ? '有效' : '异常' }}</el-tag></div>
            <div class="tongjiHang"><span>来源节点</span><span>{{ jieguo.lianZhuangtai?.laiyuanMingcheng }}</span></div>
            <div class="tongjiHang"><span>流转记录</span><el-tag type="info">{{ jieguo.tongji?.zongJiluShu }}</el-tag></div>
            <div class="tongjiHang"><span>已验签</span><el-tag type="success">{{ jieguo.tongji?.yiQianmingShu }}</el-tag></div>
            <div class="tongjiHang"><span>单证存证</span><el-tag type="warning">{{ jieguo.tongji?.danzhengShu }}</el-tag></div>
            <div class="tongjiHang"><span>全链区块</span><span>{{ jieguo.lianZhuangtai?.zongQukuaiShu }}</span></div>
          </el-card>
        </el-col>
      </el-row>

      <el-card shadow="never" class="ka">
        <template #header><span class="biaoti">全链路流转时间轴</span></template>
        <el-timeline v-if="jieguo.shijianzhou?.length">
          <el-timeline-item v-for="(jilu, i) in jieguo.shijianzhou" :key="i" :timestamp="syGeshihuaShijian(jilu.shijianchuo)" placement="top" :color="jilu.qianmingYouxiao ? '#67c23a' : '#f56c6c'" size="large">
            <el-card shadow="hover" class="jiluKa">
              <div class="jiluTou">
                <span class="huanjie">{{ jilu.huanjieMingcheng }}</span>
                <el-tag :type="jilu.qianmingYouxiao ? 'success' : 'danger'" size="small">{{ jilu.youQianming ? (jilu.qianmingYouxiao ? '签名有效' : '签名无效') : '无签名' }}</el-tag>
              </div>
              <el-descriptions :column="3" size="small">
                <el-descriptions-item label="操作角色">{{ jilu.jueseMingcheng }}</el-descriptions-item>
                <el-descriptions-item label="操作地点">{{ jilu.didian }}</el-descriptions-item>
                <el-descriptions-item label="区块高度">#{{ jilu.qukuaiSuoyin }}</el-descriptions-item>
                <el-descriptions-item label="事件编号">{{ jilu.shijianBianhao }}</el-descriptions-item>
                <el-descriptions-item label="环节标识">{{ jilu.huanjie }}</el-descriptions-item>
                <el-descriptions-item label="备注">{{ jilu.beizhu || '-' }}</el-descriptions-item>
                <el-descriptions-item label="区块哈希" :span="2"><span class="hash" :title="jilu.qukuaiHash">{{ syDuanHaxi(jilu.qukuaiHash) }}</span></el-descriptions-item>
                <el-descriptions-item label="签名说明">{{ jilu.qianmingShuoming || '-' }}</el-descriptions-item>
                <el-descriptions-item v-if="jilu.danzhengMingcheng" label="存证单证" :span="3">{{ jilu.danzhengMingcheng }} <span class="hash" :title="jilu.danzhengHash">{{ syDuanHaxi(jilu.danzhengHash, 12, 10) }}</span></el-descriptions-item>
              </el-descriptions>
            </el-card>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="该商品暂无流转记录，请到「跨境流转与存证」页面提交" />
      </el-card>
    </template>
    <el-card v-else shadow="never" class="ka">
      <el-empty description="请输入溯源码开始查询全链路流转记录">
        <el-button type="primary" :disabled="!shangpinXuanxiang.length" @click="suyuanMa = shangpinXuanxiang[0]?.suyuanMa || ''; zhixingChaxun()">查询第一个商品</el-button>
      </el-empty>
    </el-card>

    <el-dialog v-model="yanzhenDuihuakuang" title="电子单证防伪验真" width="55%">
      <div class="tishi" style="margin-bottom:16px">上传单证原件，系统重算 SHA-256 指纹并与链上存证比对，判断是否被篡改。</div>
      <el-form label-width="100px">
        <el-form-item label="溯源码"><el-input v-model="yanzhenSuyuanMa" placeholder="选填，填写后精确比对该商品存证" /></el-form-item>
        <el-form-item label="待验真文件">
          <el-upload :auto-upload="false" :limit="1" accept=".pdf,.doc,.docx,.jpg,.png,.txt" :on-change="(f) => yanzhenWenjian = f.raw">
            <el-button type="primary">选择文件</el-button>
          </el-upload>
        </el-form-item>
        <el-form-item><el-button type="success" :loading="yanzhenZhong" @click="zhixingYanzhen">开始验真</el-button></el-form-item>
      </el-form>
      <el-alert v-if="yanzhenJieguo" :title="yanzhenJieguo.xiaoxi" :type="yanzhenJieguo.heyanTongguo ? 'success' : 'error'" :closable="false" show-icon style="margin-top:12px" />
      <el-descriptions v-if="yanzhenJieguo" :column="2" border size="small" style="margin-top:12px">
        <el-descriptions-item label="验真状态">{{ yanzhenJieguo.zhuangtai }}</el-descriptions-item>
        <el-descriptions-item label="链状态">{{ yanzhenJieguo.lianYouxiao ? '有效' : '异常' }}</el-descriptions-item>
        <el-descriptions-item label="上传文件">{{ yanzhenJieguo.shangchuanWenjianming }}</el-descriptions-item>
        <el-descriptions-item label="文件指纹"><span class="hash" :title="yanzhenJieguo.shangchuanHash">{{ syDuanHaxi(yanzhenJieguo.shangchuanHash, 12, 10) }}</span></el-descriptions-item>
        <el-descriptions-item label="命中记录" :span="2">{{ (yanzhenJieguo.pipeiJilu || yanzhenJieguo.lianshangDanzhengLiebiao || []).length }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<style scoped>
.yemian { padding: 2px; }
.ka { margin-bottom: 16px; }
.biaoti { font-weight: 600; font-size: 15px; }
.tishi { color: #909399; font-size: 13px; margin-top: 4px; }
.jieguoQu { margin-bottom: 16px; }
.tongjiHang { display: flex; justify-content: space-between; align-items: center; padding: 7px 0; border-bottom: 1px solid #f0f0f0; font-size: 13px; }
.tongjiHang:last-child { border-bottom: none; }
.jiluKa { padding: 8px; }
.jiluTou { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.huanjie { font-weight: 600; font-size: 15px; }
.hash { font-family: monospace; color: #409eff; cursor: help; font-size: 12px; }
</style>
