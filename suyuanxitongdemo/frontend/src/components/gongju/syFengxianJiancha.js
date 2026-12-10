/**
 * 风险规则引擎 —— 从「事后查看存证」升级为「事中异常提醒」。
 *
 * 输入：完整账本（区块列表）+ 全网节点状态
 * 输出：结构化的风险预警列表，每条含 类型 / 等级 / 原因 / 证据 / 时间
 *
 * 四类规则：
 *   R1 同一批次重复流转   —— 同溯源码 + 同环节出现多次
 *   R2 节点时间倒挂       —— 区块按高度排序后，后块时间早于前块
 *   R3 相邻环节缺少记录   —— 同一批次的环节序列出现跳级/断裂
 *   R4 节点掉线致哈希不一致 —— 节点离线或链校验失败且全网哈希不一致
 *
 * 纯函数，无副作用；可被驾驶舱告警中心、节点监控页、演示注入共用。
 */

import { huanjieMingchengZidian } from '../../peizhi/jueseZidian.js';

// 自贸港跨境流转的标准环节顺序（取自角色字典的业务链路）
const BIAOZHUN_HUANJIE = [
  'chuchang_beian',
  'haiwai_fahuo',
  'haiyun_yunshu',
  'baoshui_ruku',
  'wenkong_xunjian',
  'baoguan_heyan',
  'haiguan_fangxing',
];

const DENGJI = {
  gaowei: { wen: '高危', se: '#ff5f6d', zh: 3 },
  zhongwei: { wen: '中危', se: '#ffc857', zh: 2 },
  diwei: { wen: '低危', se: '#3ea0ff', zh: 1 },
};

// 展示用三级风险等级：正常绿 / 待核实黄 / 异常红
// 保留内部 gaowei/zhongwei/diwei 规则判定，只在展示层映射为用户要求的三档。
export const SANJI_DENGJI = {
  zhengchang: { wen: '正常', se: '#2e9e5b', lei: 'zhengchang' },
  daishishi: { wen: '待核实', se: '#e6a23c', lei: 'daishishi' },
  yichang: { wen: '异常', se: '#f56c6c', lei: 'yichang' },
};

/** 内部危险度 → 展示三级 */
export function daoSanji(dengji) {
  if (dengji === 'gaowei') return SANJI_DENGJI.yichang;
  if (dengji === 'zhongwei' || dengji === 'diwei') return SANJI_DENGJI.daishishi;
  return SANJI_DENGJI.zhengchang;
}

function huoquShijian(kuai) {
  const ju = typeof kuai?.data === 'object' && kuai.data ? kuai.data : {};
  return ju.shijianchuo || ju.timestamp || kuai.timestamp || Date.now();
}
function juDeSuyuanMa(kuai) {
  const ju = typeof kuai?.data === 'object' && kuai.data ? kuai.data : {};
  return ju.suyuanMa || '';
}
function geShihuaShijian(ms) {
  try {
    return new Date(Number(ms)).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return String(ms);
  }
}
function duanHaxi(h) {
  const s = String(h || '');
  return s.length > 14 ? `${s.slice(0, 8)}…${s.slice(-6)}` : s;
}

/**
 * R1：同一批次重复流转
 * 同一溯源码在同一环节出现两条及以上记录 → 重复流转风险
 */
function jianchaChongfu(qukuai) {
  const chu = new Map();
  qukuai.forEach((kuai) => {
    const ju = typeof kuai.data === 'object' && kuai.data ? kuai.data : {};
    if (!ju.suyuanMa || !ju.huanjie) return;
    const k = `${ju.suyuanMa}||${ju.huanjie}`;
    if (!chu.has(k)) chu.set(k, []);
    chu.get(k).push({ kuai, ju });
  });

  const yujing = [];
  chu.forEach((xiangList, k) => {
    if (xiangList.length < 2) return;
    const [ma, huanjie] = k.split('||');
    const ming = huanjieMingchengZidian[huanjie] || huanjie;
    const suoyin = xiangList.map((x) => x.kuai.index).join('、');
    yujing.push({
      id: `R1-${ma}-${huanjie}`,
      guize: 'R1',
      leixing: '同一批次重复流转',
      dengji: 'zhongwei',
      dengjiWen: DENGJI.zhongwei.wen,
      yan: `溯源码 ${ma} 在「${ming}」环节出现 ${xiangList.length} 次（区块 #${suoyin}），存在重复存证或重复通关风险。`,
      zhengju: { suyuanMa: ma, huanjie: ming, kuaiSuoyin: xiangList.map((x) => x.kuai.index) },
      shijian: geShihuaShijian(huoquShijian(xiangList[xiangList.length - 1].kuai)),
    });
  });
  return yujing;
}

/**
 * R2：节点时间倒挂
 * 区块按高度递增排序后，后一块的写入时间早于前一块 → 时间线被篡改
 */
function jianchaShijianDaogua(qukuai) {
  const pai = [...qukuai].sort((a, b) => (a.index || 0) - (b.index || 0));
  const yujing = [];
  for (let i = 1; i < pai.length; i += 1) {
    const qian = pai[i - 1];
    const hou = pai[i];
    const tQian = huoquShijian(qian);
    const tHou = huoquShijian(hou);
    if (tHou >= tQian) continue;
    yujing.push({
      id: `R2-${hou.index}`,
      guize: 'R2',
      leixing: '节点时间倒挂',
      dengji: 'gaowei',
      dengjiWen: DENGJI.gaowei.wen,
      yan: `区块 #${hou.index} 的时间（${geShihuaShijian(tHou)}）早于前一块 #${qian.index}（${geShihuaShijian(tQian)}），时间线倒挂。`,
      zhengju: { qianKuai: qian.index, houKuai: hou.index, chaMs: Number(tQian) - Number(tHou), suyuanMa: juDeSuyuanMa(hou) },
      shijian: geShihuaShijian(tHou),
    });
  }
  return yujing;
}

/**
 * R3：相邻环节缺少记录
 * 同一批次已出现的环节，若其前序环节缺失（跳级）→ 链路不完整
 */
function jianchaHuanjieQueshi(qukuai) {
  const anPici = new Map();
  [...qukuai]
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .forEach((kuai) => {
      const ju = typeof kuai.data === 'object' && kuai.data ? kuai.data : {};
      if (!ju.suyuanMa || !ju.huanjie) return;
      if (!anPici.has(ju.suyuanMa)) anPici.set(ju.suyuanMa, []);
      anPici.get(ju.suyuanMa).push({ huanjie: ju.huanjie, index: kuai.index });
    });

  const yujing = [];
  anPici.forEach((jiLu, ma) => {
    // 规则一：环节顺序倒退（后一个区块的环节在标准序列里反而更早）
    for (let i = 1; i < jiLu.length; i += 1) {
      const qian = BIAOZHUN_HUANJIE.indexOf(jiLu[i - 1].huanjie);
      const hou = BIAOZHUN_HUANJIE.indexOf(jiLu[i].huanjie);
      if (qian < 0 || hou < 0 || hou >= qian) continue;
      yujing.push({
        id: `R3-dao-${ma}-${jiLu[i].index}`,
        guize: 'R3',
        leixing: '相邻环节缺少记录',
        dengji: 'diwei',
        dengjiWen: DENGJI.diwei.wen,
        yan: `溯源码 ${ma} 的环节顺序倒退：区块 #${jiLu[i - 1].index}「${huanjieMingchengZidian[jiLu[i - 1].huanjie] || jiLu[i - 1].huanjie}」之后出现 #${jiLu[i].index}「${huanjieMingchengZidian[jiLu[i].huanjie] || jiLu[i].huanjie}」，中间链路异常。`,
        zhengju: { suyuanMa: ma, qianKuai: jiLu[i - 1].index, houKuai: jiLu[i].index },
        shijian: geShihuaShijian(Date.now()),
      });
    }
    // 规则二：核心必经环节缺失。
    // 只把「首环节」和「末环节」视为必经：出厂备案、海关放行。
    // 演示账本的精简链路（出厂→保税入库→海关放行）完整包含首尾，不误报；
    // 注入异常删掉首/末环节时才预警。
    const you = jiLu.map((x) => x.huanjie);
    const biJing = [
      { huanjie: 'chuchang_beian', ming: '出厂备案' },
      { huanjie: 'haiguan_fangxing', ming: '自贸港海关查验放行' },
    ];
    biJing.forEach((bj) => {
      if (you.includes(bj.huanjie)) return;
      yujing.push({
        id: `R3-que-${ma}-${bj.huanjie}`,
        guize: 'R3',
        leixing: '相邻环节缺少记录',
        dengji: 'diwei',
        dengjiWen: DENGJI.diwei.wen,
        yan: `溯源码 ${ma} 缺少必经环节「${bj.ming}」，流转链不完整，无法确认货物来源或放行。`,
        zhengju: { suyuanMa: ma, queShiHuanjie: bj.ming },
        shijian: geShihuaShijian(Date.now()),
      });
    });
  });
  return yujing;
}

/**
 * R4：节点掉线后账本哈希不一致
 * 节点离线 / 链校验失败 + 全网不一致 → 分叉风险
 */
function jianchaJiedianFencha(jiedianLiebiao, quanwangYizhi) {
  const yujing = [];
  const lixian = (jiedianLiebiao || []).filter((x) => !x.zaixian);
  const shouError = (jiedianLiebiao || []).filter((x) => x.zaixian && x.valid === false);

  lixian.forEach((jiedian) => {
    yujing.push({
      id: `R4-offline-${jiedian.juese}`,
      guize: 'R4',
      leixing: '节点掉线致账本哈希不一致',
      dengji: 'gaowei',
      dengjiWen: DENGJI.gaowei.wen,
      yan: `${jiedian.mingcheng || jiedian.juese} 节点已离线，其余节点账本哈希可能与其分叉。${quanwangYizhi ? '当前全网仍一致，建议尽快恢复。' : '全网已检测到哈希不一致。'}`,
      zhengju: { juese: jiedian.juese, zhuangtai: '离线' },
      shijian: geShihuaShijian(Date.now()),
    });
  });

  shouError.forEach((jiedian) => {
    yujing.push({
      id: `R4-invalid-${jiedian.juese}`,
      guize: 'R4',
      leixing: '节点链校验失败',
      dengji: 'gaowei',
      dengjiWen: DENGJI.gaowei.wen,
      yan: `${jiedian.mingcheng || jiedian.juese} 节点链校验未通过：${jiedian.jiaoyanYuanyin || '未知原因'}，疑似账本被篡改。`,
      zhengju: { juese: jiedian.juese, yuanyin: jiedian.jiaoyanYuanyin || '', cuoWuSuoyin: jiedian.invalidIndex },
      shijian: geShihuaShijian(Date.now()),
    });
  });

  if (!quanwangYizhi && (jiedianLiebiao || []).length > 0 && !lixian.length && !shouError.length) {
    yujing.push({
      id: 'R4-fencha',
      guize: 'R4',
      leixing: '全网账本哈希不一致',
      dengji: 'gaowei',
      dengjiWen: DENGJI.gaowei.wen,
      yan: '三个节点账本最新哈希不一致，存在分叉风险，请检查节点同步状态。',
      zhengju: {},
      shijian: geShihuaShijian(Date.now()),
    });
  }
  return yujing;
}

/**
 * 主入口：执行全部规则，返回按等级排序的预警列表
 */
export function jianceFengxian({ qukuaiLiebiao = [], jiedianLiebiao = [], quanwangYizhi = true } = {}) {
  const qukuai = Array.isArray(qukuaiLiebiao) ? qukuaiLiebiao : [];
  const jiedian = Array.isArray(jiedianLiebiao) ? jiedianLiebiao : [];
  const suoYou = [
    ...jianchaChongfu(qukuai),
    ...jianchaShijianDaogua(qukuai),
    ...jianchaHuanjieQueshi(qukuai),
    ...jianchaJiedianFencha(jiedian, quanwangYizhi),
  ];
  // 高危优先，同级按时间倒序；并附加展示三级（正常/待核实/异常）
  const paiXu = suoYou.sort(
    (a, b) => DENGJI[b.dengji].zh - DENGJI[a.dengji].zh || String(b.shijian).localeCompare(String(a.shijian)),
  );
  return paiXu.map((xiang) => ({ ...xiang, sanji: daoSanji(xiang.dengji) }));
}

/**
 * 按溯源码取某条记录的风险等级（供溯源时间轴旁标注）。
 * 命中该批次任一预警 → 取最高等级；否则"正常"。
 */
export function jiluFengxianDengji(suyuanMa, yujingLiebiao = []) {
  const mingZhong = yujingLiebiao.filter(
    (x) => x.zhengju?.suyuanMa === suyuanMa || (x.id || '').includes(suyuanMa),
  );
  if (!mingZhong.length) return SANJI_DENGJI.zhengchang;
  if (mingZhong.some((x) => x.dengji === 'gaowei')) return SANJI_DENGJI.yichang;
  return SANJI_DENGJI.daishishi;
}

/** 风险扣分：用于健康度评分（每条高危 -12 / 中危 -7 / 低危 -3，下限 0） */
export function fengxianKoufen(yujingLiebiao = []) {
  return yujingLiebiao.reduce((zong, x) => zong + (DENGJI[x.dengji]?.zh === 3 ? 12 : DENGJI[x.dengji]?.zh === 2 ? 7 : 3), 0);
}

/** 分级统计：给驾驶舱卡片用 */
export function fengxianTongji(yujingLiebiao = []) {
  return {
    zong: yujingLiebiao.length,
    gaowei: yujingLiebiao.filter((x) => x.dengji === 'gaowei').length,
    zhongwei: yujingLiebiao.filter((x) => x.dengji === 'zhongwei').length,
    diwei: yujingLiebiao.filter((x) => x.dengji === 'diwei').length,
  };
}

/** 供演示注入使用：在账本副本里制造指定类型的异常 */
export function zhuruYichang(qukuaiLiebiao, leixing) {
  const fu = JSON.parse(JSON.stringify(qukuaiLiebiao || []));
  const pai = [...fu].sort((a, b) => (a.index || 0) - (b.index || 0));
  const muBiao = pai.find((x) => x.index === 1) || pai[0];
  if (!muBiao) return fu;

  if (leixing === 'chongfu') {
    // 复制一个同溯源码同环节的块，形成重复流转
    const fuZhi = JSON.parse(JSON.stringify(muBiao));
    fuZhi.index = Math.max(...pai.map((x) => x.index || 0)) + 1;
    fuZhi.hash = `0000fake${fuZhi.index}`.padEnd(64, 'f');
    fuZhi.data = { ...(fuZhi.data || {}), shijianchuo: Date.now() };
    fu.push(fuZhi);
  } else if (leixing === 'daogua' && pai.length >= 2) {
    // 让 #2 的时间早于 #1
    const hou = fu.find((x) => x.index === 2) || pai[1];
    if (hou) {
      if (!hou.data || typeof hou.data !== 'object') hou.data = {};
      hou.data.shijianchuo = huoquShijian(pai[0]) - 60 * 60 * 1000;
    }
  } else if (leixing === 'queshi') {
    // 删掉末环节（海关放行），制造「必经环节缺失」
    const shanChu = pai.find((x) => x.data?.huanjie === 'haiguan_fangxing');
    if (shanChu) {
      const i = fu.findIndex((x) => x.index === shanChu.index);
      if (i >= 0) fu.splice(i, 1);
    }
  } else if (leixing === 'quanbu') {
    const a = zhuruYichang(fu, 'chongfu');
    const b = zhuruYichang(a, 'daogua');
    return zhuruYichang(b, 'queshi');
  }
  return fu;
}

export { DENGJI };
