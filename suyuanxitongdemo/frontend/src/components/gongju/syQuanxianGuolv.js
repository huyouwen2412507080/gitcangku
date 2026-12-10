/**
 * 按角色分级查看 —— 溯源信息共享中的隐私过滤引擎
 *
 * 业务定位：
 *   同一条溯源链，不同身份看到的信息量不同：
 *   - 监管海关：全链路记录、单证指纹、报关信息、签名细节全部可见
 *   - 入驻企业：只看本企业在链上负责的节点记录，海关等他方主体以"仅监管可见"占位
 *   - 消费者：只看商品来源链路 + 验真结论，不展示内部单据与链上技术细节
 *
 * 真实业务角色映射（不脱离实际三节点）：
 *   自贸港海关 → 监管海关；海外供应商 + 保税物流仓 → 入驻企业（两种子主体可下钻）
 *
 * 重要说明：这是「演示视角分级」，用于展示信息分级思想。
 * 真实系统必须在服务端做鉴权，前端隐藏无法阻止抓包绕过。
 */
import { huanjieMingchengZidian } from '../../peizhi/jueseZidian.js';

// 锁定文案（界面统一展示，"仅监管可见"为本次需求指定标签）
export const SUO_WEN = {
  juese: '🔒 仅监管可见',
  jian: '🔒 仅监管可见',
  shangye: '🔒 商业隐私已脱敏',
};

// 入驻企业的两种真实子主体 —— 与链上操作角色一一对应
export const QIYE_ZI_JUESE = [
  { juese: 'gongyingshang', ming: '海外供应商', fu: '出厂备案 / 海外发货' },
  { juese: 'wuliu', ming: '保税物流仓', fu: '海运 / 保税入库 / 温控' },
];

// 三种查看身份。企业视角把供应商 + 物流两种链上节点合并为"入驻企业"一侧。
export const SHIJIAO_PEIZHI = {
  jianguan: {
    id: 'jianguan',
    ming: '监管海关',
    fu: '全链路可见',
    tu: 'Shield',
    yan: '监管视角：可查看全链路流转记录、完整单证、报关信息与各节点签名明细。对应链上「自贸港海关」节点。',
    kuan: ['完整单证', '报关信息', '各节点明细', '单证指纹', '区块哈希 / 签名说明'],
  },
  qiye: {
    id: 'qiye',
    ming: '入驻企业',
    fu: '仅本企业节点',
    tu: 'OfficeBuilding',
    yan: '企业视角：仅显示本企业在链上负责的节点记录，其他主体（含海关报关环节）标记为「仅监管可见」，隐藏其单证。可在下方选择具体企业主体。',
    kuan: ['本企业节点记录', '商品来源 / 批次 / 规格', '本企业环节单证', '商品档案全部字段'],
    youZiJuese: true,
  },
  xiaofeizhe: {
    id: 'xiaofeizhe',
    ming: '消费者',
    fu: '来源 + 验真',
    tu: 'User',
    yan: '消费者视角：只展示商品来源链路与验真结论，不展示内部单据、报关信息与链上技术细节。',
    kuan: ['商品名称 / 原产国', '流转环节名称', '验真结论', '流转记录条数'],
  },
};

export const SHIJIAO_LIEBIAO = Object.values(SHIJIAO_PEIZHI);

// 入驻企业在链上可对应的操作角色（供应商 + 物流均属企业侧）
const QIYE_JUESE = ['gongyingshang', 'wuliu'];

// 消费者可见的字段白名单
const XIAOFEIZHE_ZIDUAN = [
  'huanjieMingcheng', 'jueseMingcheng', 'shijianchuo', 'qianmingYouxiao', 'youQianming',
];

function shiQijian(shijiao, ziDuan, jiLu, benJuese) {
  if (shijiao === 'jianguan') return true;
  if (shijiao === 'xiaofeizhe') return XIAOFEIZHE_ZIDUAN.includes(ziDuan);
  // 企业视角：商品档案层级（jiLu 为空）全部可见；
  // 时间轴记录仅本企业负责节点可见，海关等他方主体整体占位。
  if (!jiLu) return true;
  return benJuese.includes(jiLu.caozuoJuese);
}

function suiBiao(ziDuan, jiLu, shijiao, benJuese) {
  if (shijiao === 'xiaofeizhe') {
    if (['shangpinBianma', 'guige', 'piciHao', 'chuangjianShijian'].includes(ziDuan)) return SUO_WEN.shangye;
    return SUO_WEN.jian;
  }
  // 企业视角他人（海关等）节点：统一"仅监管可见"占位
  return jiLu && !benJuese.includes(jiLu.caozuoJuese) ? SUO_WEN.juese : SUO_WEN.jian;
}

/**
 * 对溯源查询结果应用视角过滤。
 * @param {object} jieguo 查询结果（含 shangpinXinxi / lianZhuangtai / shijianzhou / tongji）
 * @param {string} shijiao 视角 id（jianguan / qiye / xiaofeizhe）
 * @param {string} [ziJuese] 企业子主体 juese（gongyingshang / wuliu），仅 qiye 视角有效
 * @returns {object} 过滤后的视图对象（不修改原始数据）
 */
export function yingyongQuanxian(jieguo, shijiao, ziJuese) {
  if (!jieguo) return null;
  const peizhi = SHIJIAO_PEIZHI[shijiao] || SHIJIAO_PEIZHI.jianguan;
  const fuZhi = JSON.parse(JSON.stringify(jieguo));
  const shiQiyeguan = shijiao === 'qiye';
  // 选定具体子主体时只看该主体；未选时看全部企业侧节点
  const benJuese = shiQiyeguan && ziJuese && QIYE_JUESE.includes(ziJuese) ? [ziJuese] : QIYE_JUESE;

  // 1. 商品档案字段级脱敏
  const shangpinZiDuan = ['shangpinBianma', 'guige', 'piciHao', 'chuangjianShijian'];
  shangpinZiDuan.forEach((ziDuan) => {
    if (fuZhi.shangpinXinxi && ziDuan in fuZhi.shangpinXinxi && !shiQijian(shijiao, ziDuan, null, benJuese)) {
      fuZhi.shangpinXinxi[ziDuan] = suiBiao(ziDuan, null, shijiao, benJuese);
    }
  });

  // 2. 统计字段脱敏
  if (fuZhi.tongji && shijiao === 'xiaofeizhe') {
    fuZhi.tongji.danzhengShu = SUO_WEN.jian;
  }
  if (fuZhi.lianZhuangtai && shijiao === 'xiaofeizhe') {
    fuZhi.lianZhuangtai.laiyuanMingcheng = '链上节点（已脱敏）';
    fuZhi.lianZhuangtai.zongQukuaiShu = SUO_WEN.jian;
  }

  // 3. 时间轴：记录级（企业）+ 字段级（消费者）过滤
  fuZhi.shijianzhou = (fuZhi.shijianzhou || []).map((jiLu) => {
    const ziShen = !shiQiyeguan || benJuese.includes(jiLu.caozuoJuese);
    const xia = {
      ...jiLu,
      _shouXian: !ziShen, // 他方主体节点 → 界面显示"仅监管可见"占位卡
      _shijiao: shijiao,
      _suodingZiDuan: [], // 记录哪些字段被遮蔽（界面统一渲染锁标）
    };
    if (ziShen) {
      Object.keys(jiLu).forEach((ziDuan) => {
        if (!shiQijian(shijiao, ziDuan, jiLu, benJuese)) {
          xia[ziDuan] = suiBiao(ziDuan, jiLu, shijiao, benJuese);
          xia._suodingZiDuan.push(ziDuan);
        }
      });
    }
    xia._yanZhengJieLun = jiLu.qianmingYouxiao ? '验真通过' : '验真未通过';
    return xia;
  });

  // 4. 视角元信息（界面展示说明卡）
  fuZhi._quanxian = {
    shijiao: peizhi.id,
    mingcheng: peizhi.ming,
    fu: peizhi.fu,
    yan: peizhi.yan,
    kuan: peizhi.kuan,
    ziJueseMing: ziJuese ? (QIYE_ZI_JUESE.find((x) => x.juese === ziJuese)?.ming || '') : '',
    keJianJiluShu: fuZhi.shijianzhou.filter((x) => !x._shouXian).length,
    zongJiluShu: fuZhi.shijianzhou.length,
  };

  return fuZhi;
}

/**
 * 判断某个字段是否已被遮蔽（供模板统一调用）。
 */
export function shiBeiZheBi(jieguo) {
  return typeof jieguo === 'string' && jieguo.startsWith('🔒');
}

/**
 * 统计各视角下的可见信息量（答辩对比用）。
 */
export function duibiXinxiLiang(jieguo) {
  return SHIJIAO_LIEBIAO.map((p) => {
    const jg = yingyongQuanxian(jieguo, p.id);
    const keJian = jg.shijianzhou.filter((x) => !x._shouXian);
    const ziDuanShu = keJian.reduce((sum, x) => sum + Object.keys(x).filter((k) => !k.startsWith('_') && !shiBeiZheBi(x[k])).length, 0);
    return {
      shijiao: p.ming,
      keJianJilu: keJian.length,
      keJianZiDuan: ziDuanShu,
    };
  });
}
