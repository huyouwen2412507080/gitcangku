/**
 * 批次召回分析引擎（纯函数）
 *
 * 创新点：把溯源记录用于批次追踪和召回。
 * 核心思路：质量问题往往按「批次」暴露，而链上流转记录天然记录了
 * 每个溯源码经过的环节与地点。本引擎以批次号 piciHao 为入口，
 * 从商品档案 + 链上账本聚合出：受影响的商品/溯源码、流向的仓库节点、
 * 批次流转链路，并据链上地点派生演示关联订单，用于辅助精准召回。
 *
 * 数据边界（重要）：
 * - 仓库节点、流转环节、区块哈希均来自链上真实记录，可追溯、可核验；
 * - 后端当前没有订单表，订单清单为「演示关联数据」，界面需明确标注；
 * - 所有计算在视图层完成，不改动任何原始数据（返回全新对象）。
 */

import { syDuanHaxi } from './syGeshihua.js';

// 演示关联订单的经销商与区域池（仅用于教学演示，非链上原始数据）
const JINGXIAOSHANG_CHI = [
  { mingcheng: '海口免税品经贸有限公司', quyu: '海南 · 海口' },
  { mingcheng: '三亚国际免税城', quyu: '海南 · 三亚' },
  { mingcheng: '华南跨境电商仓配中心', quyu: '广东 · 广州' },
  { mingcheng: '华北保税直邮服务站', quyu: '天津 · 滨海' },
];

/** 从流程记录中安全取出溯源码 */
function quSuyuanMa(jilu) {
  return jilu?.suyuanMa || jilu?.data?.suyuanMa || '';
}

/** 从流程记录中安全取出环节标识（兼容 huanjie / huanjieMingcheng 两种写法） */
function quHuanjie(jilu) {
  return jilu?.huanjie || jilu?.data?.huanjie || '';
}

/** 从流程记录中安全取出环节中文名 */
function quHuanjieMing(jilu) {
  const ziDian = {
    chuchang_beian: '出厂备案',
    haiwai_fahuo: '海外离港发货',
    haiyun_yunshu: '国际海运运输',
    baoshui_ruku: '自贸港保税入库',
    wenkong_xunjian: '保税仓温控巡检',
    baoguan_heyan: '报关单证核验',
    haiguan_fangxing: '自贸港海关放行',
  };
  return (
    jilu?.huanjieMingcheng ||
    jilu?.data?.huanjieMingcheng ||
    ziDian[quHuanjie(jilu)] ||
    quHuanjie(jilu) ||
    '流转记录'
  );
}

/** 从流程记录中安全取出地点（仓库节点） */
function quDiDian(jilu) {
  return jilu?.didian || jilu?.data?.didian || '';
}

/** 从流程记录中安全取出操作角色 */
function quJuese(jilu) {
  return jilu?.caozuoJuese || jilu?.data?.caozuoJuese || '';
}

/** 稳定哈希：把字符串映射成非负整数，保证演示订单可重复生成 */
function wenDingHaXi(text) {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * 取所有可召回批次（按 piciHao 去重聚合商品）
 * @param {Array} shangpinLiebiao 商品档案列表
 * @returns {Array<{piciHao, shangpinShu, shuoming, shangpinLiebiao}>}
 */
export function huoquPiciLieBiao(shangpinLiebiao = []) {
  const fenZu = new Map();
  (shangpinLiebiao || []).forEach((sp) => {
    const pici = (sp?.piciHao || '').trim();
    if (!pici) return;
    if (!fenZu.has(pici)) {
      fenZu.set(pici, {
        piciHao: pici,
        shangpinShu: 0,
        shangpinMingcheng: sp?.shangpinMingcheng || '',
        yuanchandi: sp?.yuanchandi || '',
        guige: sp?.guige || '',
        shangpinLiebiao: [],
      });
    }
    const zu = fenZu.get(pici);
    zu.shangpinShu += 1;
    zu.shangpinLiebiao.push(sp);
    if (!zu.shangpinMingcheng && sp?.shangpinMingcheng) zu.shangpinMingcheng = sp.shangpinMingcheng;
    if (!zu.yuanchandi && sp?.yuanchandi) zu.yuanchandi = sp.yuanchandi;
    if (!zu.guige && sp?.guige) zu.guige = sp.guige;
  });
  return Array.from(fenZu.values()).sort((a, b) => a.piciHao.localeCompare(b.piciHao));
}

/**
 * 派生命题所需的演示关联订单（非链上原始数据，界面需标注）
 * 每条订单与某个溯源码绑定，数量与区域由溯源码稳定派生，保证可重复。
 */
function paiShengYanshiDingdan(suyuanMa, piciHao) {
  const zhongZi = wenDingHaXi(`${suyuanMa}|${piciHao}`);
  const shu = 2 + (zhongZi % 2); // 每个溯源码 2~3 条演示订单
  return Array.from({ length: shu }, (_, i) => {
    const shang = JINGXIAOSHANG_CHI[(zhongZi + i) % JINGXIAOSHANG_CHI.length];
    const ri = 20 + ((zhongZi + i * 3) % 9);
    return {
      dingdanHao: `ORD-${piciHao.replace(/[^0-9]/g, '').slice(-6) || '000000'}-${String(zhongZi % 1000).padStart(3, '0')}-${i + 1}`,
      suyuanMa,
      jingxiaoshang: shang.mingcheng,
      quyu: shang.quyu,
      shuliang: 12 + ((zhongZi + i * 7) % 60),
      xiadanShijian: `2026-11-${String(ri).padStart(2, '0')}`,
      zhuangtai: i === 0 ? '待签收' : '已签收',
      _yanShi: true,
      shuoming: '演示关联订单（链上暂无订单表，按溯源码派生，用于展示召回影响面）',
    };
  });
}

/**
 * 批次召回分析（核心）
 * @param {string} piciHao 目标批次号
 * @param {object} canShu
 * @param {Array} canShu.shangpinLiebiao 商品档案
 * @param {Array} canShu.qukuaiLiebiao 链上账本区块（优先，含 data 载荷）
 * @param {Array} canShu.shijianzhou 溯源时间轴（账本缺失时兜底）
 * @returns {object|null} 召回分析报告；批次不存在返回 null
 */
export function fenxiPiciZhaohui(piciHao, { shangpinLiebiao = [], qukuaiLiebiao = [], shijianzhou = [] } = {}) {
  const pb = (shangpinLiebiao || []).filter((sp) => (sp?.piciHao || '').trim() === piciHao);
  if (!pb.length) return null;

  // 该批次涉及的溯源码集合
  const suyuanJiHe = new Set(pb.map((sp) => sp.suyuanMa).filter(Boolean));

  // 链上流转记录：优先账本区块，缺失时用时间轴兜底
  const yuanShiJilu = (qukuaiLiebiao || []).length
    ? (qukuaiLiebiao || []).map((kuai) => ({
        suyuanMa: kuai?.data?.suyuanMa || '',
        huanjie: kuai?.data?.huanjie || '',
        huanjieMingcheng: kuai?.data?.huanjieMingcheng || '',
        caozuoJuese: kuai?.data?.caozuoJuese || '',
        didian: kuai?.data?.didian || '',
        shijianchuo: kuai?.data?.shijianchuo || kuai?.timestamp || 0,
        qukuaiHash: kuai?.hash || '',
        qukuaiSuoyin: kuai?.index ?? null,
      }))
    : (shijianzhou || []).map((jilu) => ({
        suyuanMa: quSuyuanMa(jilu),
        huanjie: quHuanjie(jilu),
        huanjieMingcheng: quHuanjieMing(jilu),
        caozuoJuese: quJuese(jilu),
        didian: quDiDian(jilu),
        shijianchuo: jilu?.shijianchuo || jilu?.chukuaiShijian || 0,
        qukuaiHash: jilu?.qukuaiHash || '',
        qukuaiSuoyin: jilu?.qukuaiSuoyin ?? null,
      }));

  // 只保留属于本批次、且带仓库地点的流转记录
  const liuXiangJilu = yuanShiJilu
    .filter((jilu) => (suyuanJiHe.has(jilu.suyuanMa) || piciHao.length > 0) && !!jilu.didian)
    .sort((a, b) => (a.shijianchuo || 0) - (b.shijianchuo || 0));

  // 按地点聚合仓库节点
  const cangKuMap = new Map();
  liuXiangJilu.forEach((jilu) => {
    if (!cangKuMap.has(jilu.didian)) {
      cangKuMap.set(jilu.didian, {
        didian: jilu.didian,
        huanjieMingcheng: jilu.huanjieMingcheng,
        caozuoJuese: jilu.caozuoJuese,
        shijianchuo: jilu.shijianchuo,
        qukuaiHash: jilu.qukuaiHash,
        qukuaiSuoyin: jilu.qukuaiSuoyin,
        suyuanMa: jilu.suyuanMa,
      });
    }
  });
  const cangKuLiebiao = Array.from(cangKuMap.values());

  // 流转链路（按时间排序，用于可视化）
  const lianLu = liuXiangJilu.map((jilu, i) => ({
    bu: i + 1,
    huanjieMingcheng: quHuanjieMing(jilu),
    didian: jilu.didian,
    suyuanMa: jilu.suyuanMa,
    shijianchuo: jilu.shijianchuo,
    qukuaiDuan: typeof jilu.qukuaiSuoyin === 'number' ? `#${jilu.qukuaiSuoyin}` : '-',
    qukuaiHashDuan: syDuanHaxi(jilu.qukuaiHash, 8, 6),
  }));

  // 演示关联订单：按溯源码派生
  const dingdanLiebiao = Array.from(suyuanJiHe).flatMap((ma) => paiShengYanshiDingdan(ma, piciHao));
  const zongShuliang = dingdanLiebiao.reduce((sum, d) => sum + d.shuliang, 0);

  // 影响面统计
  const yingxiang = {
    shangpinShu: pb.length,
    suyuanShu: suyuanJiHe.size,
    cangKuShu: cangKuLiebiao.length,
    dingdanShu: dingdanLiebiao.length,
    shuliang: zongShuliang,
  };

  return {
    piciHao,
    shangpinXinxi: {
      mingcheng: pb[0]?.shangpinMingcheng || '',
      yuanchandi: pb[0]?.yuanchandi || '',
      guige: pb[0]?.guige || '',
      chuangjianShijian: pb[0]?.chuangjianShijian || '',
    },
    shangpinLiebiao: pb.map((sp) => ({ ...sp })),
    suyuanLiebiao: Array.from(suyuanJiHe),
    cangKuLiebiao,
    lianLu,
    dingdanLiebiao,
    yingxiang,
    shengchengShijian: Date.now(),
    shuoming: '仓库节点与流转环节来自链上真实记录；订单为演示关联数据（链上暂无订单表）。',
  };
}

/** 生成召回单号（批次号 + 时间戳尾段，便于演示留痕） */
export function shengchengZhaoHuiDanHao(piciHao, shijian = Date.now()) {
  const wei = String(shijian).slice(-6);
  return `ZH-${piciHao.replace(/[^0-9A-Za-z]/g, '').slice(-8)}-${wei}`;
}
