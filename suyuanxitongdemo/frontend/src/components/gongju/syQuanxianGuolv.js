/**
 * 按角色分级查看 —— 溯源信息共享中的隐私过滤引擎
 *
 * 业务定位：
 *   同一条溯源链，不同身份看到的信息量不同：
 *   - 海关 / 监管：全链路记录、单证指纹、签名细节全部可见
 *   - 企业（按自身角色）：只看自己负责的环节，他人环节显示占位与受限提示
 *   - 消费者：只看来源与验真结论，隐藏商业字段与链上技术细节
 *
 * 重要说明：这是「演示视角分级」，用于展示信息分级思想。
 * 真实系统必须在服务端做鉴权，前端隐藏无法阻止抓包绕过。
 */
import { huanjieMingchengZidian } from '../../peizhi/jueseZidian.js';

// 锁定文案（界面统一展示，避免各处硬编码）
export const SUO_WEN = {
  juese: '🔒 仅负责主体可见',
  jian: '🔒 仅海关/监管可见',
  shangye: '🔒 商业隐私已脱敏',
};

// 四种视角。qiye 按角色拆成供应商 / 物流，切换时差异更直观。
export const SHIJIAO_PEIZHI = {
  jianguan: {
    id: 'jianguan',
    ming: '海关 / 监管',
    fu: '全链路可见',
    tu: 'Shield',
    yan: '监管视角：可查看全链路流转记录、单证指纹与签名验真细节。',
    kuan: ['商品档案全部字段', '全链路流转记录', '单证名称与指纹', '操作地点 / 事件编号', '区块哈希 / 签名说明'],
  },
  gongyingshang: {
    id: 'gongyingshang',
    ming: '企业 · 海外供应商',
    fu: '仅自身环节',
    tu: 'OfficeBuilding',
    yan: '企业视角：仅可见自身负责环节（出厂备案、海外发货）的完整记录，其他主体环节以占位显示。',
    kuan: ['商品档案全部字段', '自身负责环节记录', '自身环节单证', '来源 / 批次 / 规格'],
  },
  wuliu: {
    id: 'wuliu',
    ming: '企业 · 保税物流仓',
    fu: '仅自身环节',
    tu: 'Van',
    yan: '企业视角：仅可见自身负责环节（海运、保税入库、温控巡检）的完整记录，其他主体环节以占位显示。',
    kuan: ['商品档案全部字段', '自身负责环节记录', '自身环节单证', '来源 / 批次 / 规格'],
  },
  xiaofeizhe: {
    id: 'xiaofeizhe',
    ming: '消费者',
    fu: '来源 + 验真',
    tu: 'User',
    yan: '消费者视角：仅展示商品来源、流转环节名与验真结论，商业字段与链上技术细节全部脱敏。',
    kuan: ['商品名称 / 原产国', '流转环节名称', '验真结论', '流转记录条数'],
  },
};

export const SHIJIAO_LIEBIAO = Object.values(SHIJIAO_PEIZHI);

// 视角 → 允许查看的企业角色（用于记录级过滤）
const QIYE_JUESE = {
  gongyingshang: 'gongyingshang',
  wuliu: 'wuliu',
};

function shiQijian(shijiao, ziDuan, jiLu) {
  if (shijiao === 'jianguan') return true;
  if (shijiao === 'xiaofeizhe') {
    // 消费者只看：环节名、角色名、时间、验真结论
    return ['huanjieMingcheng', 'jueseMingcheng', 'shijianchuo', 'qianmingYouxiao', 'youQianming'].includes(ziDuan);
  }
  // 企业视角：商品档案层级（jiLu 为空）全部可见；
  // 时间轴记录则仅自身负责环节可见，他人记录整体占位。
  if (!jiLu) return true;
  return QIYE_JUESE[shijiao] === jiLu.caozuoJuese;
}

function suiBiao(ziDuan, jiLu, shijiao) {
  if (shijiao === 'xiaofeizhe') {
    if (ziDuan === 'shangpinBianma' || ziDuan === 'guige' || ziDuan === 'piciHao' || ziDuan === 'chuangjianShijian') return SUO_WEN.shangye;
    if (ziDuan === 'danzhengShu') return SUO_WEN.jian;
    return SUO_WEN.jian;
  }
  // 企业视角他人记录：统一占位文案
  return jiLu && jiLu.caozuoJuese !== QIYE_JUESE[shijiao] ? SUO_WEN.juese : SUO_WEN.jian;
}

/**
 * 对溯源查询结果应用视角过滤。
 * @param {object} jieguo 查询结果（含 shangpinXinxi / lianZhuangtai / shijianzhou / tongji）
 * @param {string} shijiao 视角 id
 * @returns {object} 过滤后的视图对象（不修改原始数据）
 */
export function yingyongQuanxian(jieguo, shijiao) {
  if (!jieguo) return null;
  const peizhi = SHIJIAO_PEIZHI[shijiao] || SHIJIAO_PEIZHI.jianguan;
  const fuZhi = JSON.parse(JSON.stringify(jieguo));
  const shiQiyeguan = shijiao === 'gongyingshang' || shijiao === 'wuliu';
  const benJuese = QIYE_JUESE[shijiao];

  // 1. 商品档案字段级脱敏
  const shangpinZiDuan = ['shangpinBianma', 'guige', 'piciHao', 'chuangjianShijian'];
  shangpinZiDuan.forEach((ziDuan) => {
    if (fuZhi.shangpinXinxi && ziDuan in fuZhi.shangpinXinxi && !shiQijian(shijiao, ziDuan, null)) {
      fuZhi.shangpinXinxi[ziDuan] = suiBiao(ziDuan, null, shijiao);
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
    const ziShen = !shiQiyeguan || jiLu.caozuoJuese === benJuese;
    const xia = {
      ...jiLu,
      _shouXian: !ziShen, // 他人环节 → 界面显示占位卡
      _shijiao: shijiao,
      _suodingZiDuan: [], // 记录哪些字段被遮蔽（界面统一渲染锁标）
    };
    if (ziShen) {
      // 企业：他人字段已占位；消费者：逐字段遮蔽
      Object.keys(jiLu).forEach((ziDuan) => {
        if (!shiQijian(shijiao, ziDuan, jiLu)) {
          xia[ziDuan] = suiBiao(ziDuan, jiLu, shijiao);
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
    keJianJiluShu: fuZhi.shijianzhou.filter((x) => !x._shouXian).length,
    zongJiluShu: fuZhi.shijianzhou.length,
  };

  return fuZhi;
}

/**
 * 判断某个字段是否已被遮蔽（供模板统一调用）。
 */
export function shiBeiZheBi(jieguo, ziDuan) {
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
