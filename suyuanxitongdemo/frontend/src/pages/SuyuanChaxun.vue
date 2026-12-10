<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { chaxunSuyuanShijianzhou } from '../api/suyuanApi.js'
import { huoquShangpinLiebiao } from '../api/shangpinApi.js'
import { heyanDanzhengWenjian } from '../api/danzhengApi.js'
import { syDuanHaxi, syGeshihuaShijian } from '../components/gongju/syGeshihua.js'
import {
  SHIJIAO_LIEBIAO, SHIJIAO_PEIZHI, QIYE_ZI_JUESE, yingyongQuanxian, shiBeiZheBi,
} from '../components/gongju/syQuanxianGuolv.js'
import { jianceFengxian, jiluFengxianDengji } from '../components/gongju/syFengxianJiancha.js'

const suyuanMa = ref('')
const jieguo = ref(null) // 原始完整结果（监管视角全量）
const jiazaiZhong = ref(false)
const shangpinXuanxiang = ref([])

/* ===== 风险等级标注：对当前链做预警检测，逐条标注 正常/待核实/异常 ===== */
const yujingLiebiao = ref([])
function jiluDengji(ma) { return jiluFengxianDengji(ma, yujingLiebiao.value) }

/* ===== 创新：按角色分级查看（共享中的隐私分级） ===== */
const dangqianShijiao = ref('jianguan')
// 入驻企业的具体子主体（海外供应商 / 保税物流仓），对应真实链上节点角色
const dangqianZiJuese = ref('gongyingshang')
// 视图结果：按当前视角实时过滤，不修改原始数据
const xianShiJieguo = computed(() => yingyongQuanxian(jieguo.value, dangqianShijiao.value, dangqianZiJuese.value))
const dangqianPeizhi = computed(() => SHIJIAO_PEIZHI[dangqianShijiao.value] || SHIJIAO_PEIZHI.jianguan)
function qiehuanShijiao(id) {
  if (!SHIJIAO_PEIZHI[id]) return
  dangqianShijiao.value = id
}
function qiehuanZiJuese(juese) {
  dangqianZiJuese.value = juese
}
// 字段遮蔽样式：被脱敏的字段用虚线框 + 锁图标突出展示
const suoClass = (v) => (shiBeiZheBi(v) ? 'suoZiDuan' : '')
// 时间轴 color：消费者视角统一绿色（只看结论），企业他人记录灰色
function jiluYanSe(jilu) {
  if (jilu._shouXian) return '#c0c4cc'
  return jilu.qianmingYouxiao ? '#67c23a' : '#f56c6c'
}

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
    // 用该商品自身的流转记录跑一次风险检测，得到每条记录的风险等级
    const kuai = (jieguo.value.shijianzhou || []).map((jilu) => ({
      index: jilu.qukuaiSuoyin,
      timestamp: jilu.shijianchuo,
      data: { suyuanMa: jilu.suyuanMa, huanjie: jilu.huanjie, shijianchuo: jilu.shijianchuo },
    }))
    yujingLiebiao.value = jianceFengxian({ qukuaiLiebiao: kuai, jiedianLiebiao: [] })
    // 预先在原始数据上标注每条记录的风险等级（过滤后不丢失）
    ;(jieguo.value.shijianzhou || []).forEach((jilu) => {
      jilu._fengxianDengji = jiluFengxianDengji(jilu.suyuanMa, yujingLiebiao.value)
    })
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

    <!-- 创新：按角色分级查看——同一条链，不同身份看到的信息不同 -->
    <el-card shadow="never" class="ka shijiaoKa">
      <template #header>
        <div class="shijiaoTou">
          <span class="biaoti">查看身份</span>
          <span class="shijiaoFu">同一条溯源链，不同主体看到的信息不同 · 兼顾透明与商业隐私</span>
        </div>
      </template>
      <div class="shijiaoAnniuZu">
        <button
          v-for="p in SHIJIAO_LIEBIAO"
          :key="p.id"
          class="shijiaoAnniu"
          :class="{ 'xuanZhong': dangqianShijiao === p.id }"
          @click="qiehuanShijiao(p.id)"
        >
          <el-icon><component :is="p.tu" /></el-icon>
          <span class="shijiaoWen"><strong>{{ p.ming }}</strong><small>{{ p.fu }}</small></span>
        </button>
      </div>
      <!-- 入驻企业下钻：对应真实链上主体（海外供应商 / 保税物流仓） -->
      <div v-if="dangqianShijiao === 'qiye'" class="ziJueseQu">
        <span class="ziJueseBiaoti">企业主体</span>
        <div class="ziJueseAnniuZu">
          <button
            v-for="z in QIYE_ZI_JUESE"
            :key="z.juese"
            class="ziJueseAnniu"
            :class="{ 'xuanZhong': dangqianZiJuese === z.juese }"
            @click="qiehuanZiJuese(z.juese)"
          >
            <strong>{{ z.ming }}</strong><small>{{ z.fu }}</small>
          </button>
        </div>
        <div class="ziJueseShuoming">该身份对应链上「{{ QIYE_ZI_JUESE.find(x => x.juese === dangqianZiJuese)?.ming }}」节点，只查看本主体负责环节的存证记录。</div>
      </div>
      <div class="shijiaoShuoming">
        <el-alert :title="dangqianPeizhi.yan" type="info" :closable="false" show-icon />
        <div class="shijiaoKuan">
          <span v-for="(k, i) in dangqianPeizhi.kuan" :key="i" class="kuanBiao"><el-icon><Select /></el-icon> {{ k }}</span>
        </div>
      </div>
      <div class="quanxianTishi">说明：本页为<b>演示视角分级</b>，前端按身份遮蔽字段；真实系统须在服务端鉴权，前端隐藏不能阻止抓包绕过。</div>
    </el-card>

    <template v-if="jieguo">
      <el-row :gutter="16" class="jieguoQu">
        <el-col :span="16">
          <el-card shadow="never">
            <template #header><span class="biaoti">商品档案 <span class="shijiaoBiao">{{ xianShiJieguo._quanxian?.mingcheng }}视角</span></span></template>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="溯源码"><el-tag type="primary" effect="dark">{{ xianShiJieguo.suyuanMa }}</el-tag></el-descriptions-item>
              <el-descriptions-item label="商品编码"><span :class="suoClass(xianShiJieguo.shangpinXinxi?.shangpinBianma)">{{ xianShiJieguo.shangpinXinxi?.shangpinBianma }}</span></el-descriptions-item>
              <el-descriptions-item label="商品名称">{{ xianShiJieguo.shangpinXinxi?.shangpinMingcheng }}</el-descriptions-item>
              <el-descriptions-item label="原产国">{{ xianShiJieguo.shangpinXinxi?.yuanchandi }}</el-descriptions-item>
              <el-descriptions-item label="规格"><span :class="suoClass(xianShiJieguo.shangpinXinxi?.guige)">{{ xianShiJieguo.shangpinXinxi?.guige }}</span></el-descriptions-item>
              <el-descriptions-item label="批次号"><span :class="suoClass(xianShiJieguo.shangpinXinxi?.piciHao)">{{ xianShiJieguo.shangpinXinxi?.piciHao }}</span></el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card shadow="never">
            <template #header><span class="biaoti">链上状态与统计</span></template>
            <div class="tongjiHang"><span>区块链校验</span><el-tag :type="xianShiJieguo.lianZhuangtai?.lianYouxiao ? 'success' : 'danger'" effect="dark">{{ xianShiJieguo.lianZhuangtai?.lianYouxiao ? '有效' : '异常' }}</el-tag></div>
            <div class="tongjiHang"><span>来源节点</span><span :class="suoClass(xianShiJieguo.lianZhuangtai?.laiyuanMingcheng)">{{ xianShiJieguo.lianZhuangtai?.laiyuanMingcheng }}</span></div>
            <div class="tongjiHang"><span>流转记录</span><el-tag type="info">{{ xianShiJieguo.tongji?.zongJiluShu }}</el-tag></div>
            <div class="tongjiHang"><span>已验签</span><el-tag type="success">{{ xianShiJieguo.tongji?.yiQianmingShu }}</el-tag></div>
            <div class="tongjiHang"><span>单证存证</span><span :class="suoClass(xianShiJieguo.tongji?.danzhengShu)">{{ xianShiJieguo.tongji?.danzhengShu }}</span></div>
            <div class="tongjiHang"><span>全链区块</span><span :class="suoClass(xianShiJieguo.lianZhuangtai?.zongQukuaiShu)">{{ xianShiJieguo.lianZhuangtai?.zongQukuaiShu }}</span></div>
          </el-card>
        </el-col>
      </el-row>

      <el-card shadow="never" class="ka">
        <template #header>
          <div class="shijiaoTou">
            <span class="biaoti">全链路流转时间轴 <span class="shijiaoBiao">{{ xianShiJieguo._quanxian?.mingcheng }} · 可见 {{ xianShiJieguo._quanxian?.keJianJiluShu }}/{{ xianShiJieguo._quanxian?.zongJiluShu }} 条</span></span>
            <span class="shijiaoFu">共 {{ xianShiJieguo.shijianzhou?.length || 0 }} 条链上记录</span>
          </div>
        </template>
        <el-timeline v-if="xianShiJieguo.shijianzhou?.length">
          <el-timeline-item
            v-for="(jilu, i) in xianShiJieguo.shijianzhou"
            :key="i"
            :timestamp="syGeshihuaShijian(jilu.shijianchuo)"
            placement="top"
            :color="jiluYanSe(jilu)"
            size="large"
          >
            <!-- 企业视角：他人负责环节 → 占位卡，不暴露任何细节 -->
            <el-card v-if="jilu._shouXian" shadow="never" class="jiluKa shouXianKa">
              <div class="jiluTou">
                <span class="huanjie">{{ jilu.huanjieMingcheng || '受限环节' }}</span>
                <span>
                  <span class="fengxianBiao" :style="{ background: (jilu._fengxianDengji || jiluDengji(jilu.suyuanMa)).se }">{{ (jilu._fengxianDengji || jiluDengji(jilu.suyuanMa)).wen }}</span>
                  <el-tag type="info" size="small" effect="plain" style="margin-left:6px">🔒 仅监管可见</el-tag>
                </span>
              </div>
              <div class="shouXianWen">该环节由 <b>{{ jilu.jueseMingcheng || '其他主体' }}</b> 负责，非当前所选主体，按信息分级策略，含报关信息与单证在内的详情<b>仅监管可见</b>。</div>
            </el-card>

            <!-- 消费者视角：极简卡，只看来源环节 + 验真结论 -->
            <el-card v-else-if="dangqianShijiao === 'xiaofeizhe'" shadow="hover" class="jiluKa xiaofeiKa">
              <div class="jiluTou">
                <span class="huanjie">{{ jilu.huanjieMingcheng }}</span>
                <span>
                  <span class="fengxianBiao" :style="{ background: (jilu._fengxianDengji || jiluDengji(jilu.suyuanMa)).se }">{{ (jilu._fengxianDengji || jiluDengji(jilu.suyuanMa)).wen }}</span>
                  <el-tag :type="jilu._yanZhengJieLun === '验真通过' ? 'success' : 'danger'" size="small" style="margin-left:6px">{{ jilu._yanZhengJieLun }}</el-tag>
                </span>
              </div>
              <div class="xiaofeiWen"><el-icon><CircleCheck /></el-icon> 该环节已在区块链存证，来源 {{ jilu.jueseMingcheng }}，消费者可见来源与验真结论。</div>
            </el-card>

            <!-- 海关/监管、企业自身环节：完整字段，遮蔽处显示锁定标记 -->
            <el-card v-else shadow="hover" class="jiluKa">
              <div class="jiluTou">
                <span class="huanjie">{{ jilu.huanjieMingcheng }}</span>
                <span>
                  <span class="fengxianBiao" :style="{ background: (jilu._fengxianDengji || jiluDengji(jilu.suyuanMa)).se }">{{ (jilu._fengxianDengji || jiluDengji(jilu.suyuanMa)).wen }}</span>
                  <el-tag :type="jilu.qianmingYouxiao ? 'success' : 'danger'" size="small" style="margin-left:6px">{{ jilu.youQianming ? (jilu.qianmingYouxiao ? '签名有效' : '签名无效') : '无签名' }}</el-tag>
                </span>
              </div>
              <el-descriptions :column="3" size="small">
                <el-descriptions-item label="操作角色">{{ jilu.jueseMingcheng }}</el-descriptions-item>
                <el-descriptions-item label="操作地点"><span :class="suoClass(jilu.didian)">{{ jilu.didian }}</span></el-descriptions-item>
                <el-descriptions-item label="区块高度"><span :class="suoClass(jilu.qukuaiSuoyin)">#{{ jilu.qukuaiSuoyin }}</span></el-descriptions-item>
                <el-descriptions-item label="事件编号"><span :class="suoClass(jilu.shijianBianhao)">{{ jilu.shijianBianhao }}</span></el-descriptions-item>
                <el-descriptions-item label="环节标识"><span :class="suoClass(jilu.huanjie)">{{ jilu.huanjie }}</span></el-descriptions-item>
                <el-descriptions-item label="备注"><span :class="suoClass(jilu.beizhu)">{{ jilu.beizhu || '-' }}</span></el-descriptions-item>
                <el-descriptions-item label="区块哈希" :span="2"><span class="hash" :class="suoClass(jilu.qukuaiHash)" :title="jilu.qukuaiHash">{{ shiBeiZheBi(jilu.qukuaiHash) ? jilu.qukuaiHash : syDuanHaxi(jilu.qukuaiHash) }}</span></el-descriptions-item>
                <el-descriptions-item label="签名说明"><span :class="suoClass(jilu.qianmingShuoming)">{{ jilu.qianmingShuoming || '-' }}</span></el-descriptions-item>
                <el-descriptions-item v-if="jilu.danzhengMingcheng && !shiBeiZheBi(jilu.danzhengMingcheng)" label="存证单证" :span="3">{{ jilu.danzhengMingcheng }} <span class="hash" :title="jilu.danzhengHash">{{ syDuanHaxi(jilu.danzhengHash, 12, 10) }}</span></el-descriptions-item>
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

/* ===== 创新：按角色分级查看 ===== */
.shijiaoKa { border: 1px solid rgba(var(--sy-zhu-rgb), 0.22); background: rgba(var(--sy-beijing-rgb), 0.66); }
.shijiaoTou { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.shijiaoFu { font-size: 11px; color: var(--sy-jiashi-wenzi-ci); font-weight: 400; }
.shijiaoBiao { font-size: 10px; font-weight: 500; padding: 2px 8px; border-radius: 10px; color: #fff; background: var(--sy-jiashi-lan); vertical-align: middle; }
.shijiaoAnniuZu { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin: 6px 0 12px; }
.shijiaoAnniu {
  display: flex; align-items: center; gap: 10px; padding: 11px 12px; cursor: pointer; text-align: left;
  border: 1px solid var(--sy-jiashi-biankuang); border-radius: 10px; background: rgba(var(--sy-beijing-rgb), 0.72);
  color: var(--sy-jiashi-wenzi); transition: all 0.2s ease;
}
.shijiaoAnniu:hover { border-color: var(--sy-jiashi-biankuang-liang); transform: translateY(-2px); box-shadow: var(--sy-jiashi-guang); }
.shijiaoAnniu.xuanZhong { border-color: var(--sy-jiashi-lan); background: rgba(var(--sy-zhu-rgb), 0.12); box-shadow: 0 0 0 1px var(--sy-jiashi-lan) inset; }
.shijiaoAnniu > .el-icon { font-size: 19px; color: var(--sy-jiashi-lan); flex-shrink: 0; }
.shijiaoWen { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.shijiaoWen strong { font-size: 12px; }
.shijiaoWen small { font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.shijiaoShuoming :deep(.el-alert__title) { font-size: 12px; line-height: 1.5; }
.shijiaoKuan { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.kuanBiao { display: inline-flex; align-items: center; gap: 3px; font-size: 11px; padding: 3px 9px; border-radius: 12px; background: rgba(var(--sy-qing-rgb), 0.12); color: var(--sy-jiashi-wenzi); }
.kuanBiao .el-icon { color: var(--sy-jiashi-qing); font-size: 12px; }
.quanxianTishi { margin-top: 10px; font-size: 10px; color: var(--sy-jiashi-wenzi-ci); line-height: 1.6; }
.quanxianTishi b { color: var(--sy-jiashi-hong); }

/* 入驻企业子主体下钻 */
.ziJueseQu { margin: 6px 0 12px; padding: 10px 12px; border-radius: 10px; background: rgba(var(--sy-zhu-rgb), 0.06); border: 1px dashed var(--sy-jiashi-biankuang-liang); }
.ziJueseBiaoti { font-size: 11px; font-weight: 600; color: var(--sy-jiashi-wenzi); margin-right: 10px; }
.ziJueseAnniuZu { display: inline-flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.ziJueseAnniu {
  display: inline-flex; flex-direction: column; gap: 2px; padding: 7px 14px; cursor: pointer; text-align: left;
  border: 1px solid var(--sy-jiashi-biankuang); border-radius: 8px; background: rgba(var(--sy-beijing-rgb), 0.72);
  color: var(--sy-jiashi-wenzi); transition: all 0.2s ease;
}
.ziJueseAnniu:hover { border-color: var(--sy-jiashi-lan); }
.ziJueseAnniu.xuanZhong { border-color: var(--sy-jiashi-qing); background: rgba(var(--sy-qing-rgb), 0.14); box-shadow: 0 0 0 1px var(--sy-jiashi-qing) inset; }
.ziJueseAnniu strong { font-size: 12px; }
.ziJueseAnniu small { font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.ziJueseShuoming { margin-top: 8px; font-size: 10px; color: var(--sy-jiashi-wenzi-ci); }
.suoZiDuan {
  display: inline-block; padding: 1px 7px; border-radius: 4px; font-size: 11px;
  color: var(--sy-jiashi-wenzi-ci); background: rgba(var(--sy-ci-rgb), 0.09);
  border: 1px dashed var(--sy-jiashi-biankuang-liang);
}
.shouXianKa { background: rgba(var(--sy-ci-rgb), 0.05) !important; border: 1px dashed var(--sy-jiashi-biankuang); }
.shouXianWen { font-size: 11px; color: var(--sy-jiashi-wenzi-ci); line-height: 1.6; }
.shouXianWen b { color: var(--sy-jiashi-wenzi); }
.xiaofeiWen { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--sy-jiashi-wenzi-ci); }
.xiaofeiWen .el-icon { color: var(--sy-jiashi-qing); }

/* 溯源记录旁风险等级标注：正常绿 / 待核实黄 / 异常红 */
.fengxianBiao { display: inline-block; color: #fff; font-size: 10px; font-weight: 500; padding: 2px 8px; border-radius: 10px; vertical-align: middle; }
</style>
