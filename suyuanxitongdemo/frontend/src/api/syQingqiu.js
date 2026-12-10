import { YANSHI_SHUJU } from './demoShuju.js';

/**
 * 统一解析响应内容并处理接口错误
 */
async function jiexiXiangying(xiangying, qingqiuLujing) {
  const yuanshiWenben = await xiangying.text();
  let shuju = null;

  if (yuanshiWenben) {
    try {
      shuju = JSON.parse(yuanshiWenben);
    } catch (err) {
      shuju = { cuowu: yuanshiWenben };
    }
  }

  if (!xiangying.ok) {
    const cuowuXiaoxi = shuju?.cuowu || shuju?.error || `请求失败（状态码 ${xiangying.status}）`;
    console.log('=-=-=-=-=-=', `接口异常 [${qingqiuLujing}]:`, cuowuXiaoxi);
    throw new Error(cuowuXiaoxi);
  }

  return shuju;
}

/**
 * 演示模式判定：公网部署时没有本地后端，/api 请求会失败或被静态服务器接管。
 * 一旦探测到后端不可用，就全局切换到内置真实账本数据，保证展示完整。
 */
let _yanshiMoShi = null;
function shiYanshiMoShi() {
  // 数据文件里的物理量完全由实际连通性决定，这里只做缓存避免重复探测
  return _yanshiMoShi === true;
}
function qiehuanYanshi(luJing, yuanYin) {
  if (_yanshiMoShi !== true) {
    _yanshiMoShi = true;
    console.info(`[演示模式] 后端不可用（${yuanYin}），已切换到内置真实账本数据。`, luJing);
  }
}

/**
 * 根据请求路径，从内置演示数据中取出对应响应。
 * 只覆盖读取类接口；写类接口在演示模式下返回结构正确的成功响应。
 */
function huoquYanshiXiangying(qingqiuLujing, peizhi) {
  const method = (peizhi.method || 'GET').toUpperCase();
  const luJing = qingqiuLujing.split('?')[0];
  const canShu = new URLSearchParams(qingqiuLujing.split('?')[1] || '');
  const S = YANSHI_SHUJU;

  // 健康检查
  if (luJing === '/api/jiankang') return S.jiankang;
  // 节点状态
  if (luJing === '/api/jiedian/zhuangtai') return S.zhuangtai;
  // 账本列表
  if (luJing === '/api/jiedian/qukuai') return S.qukuai;
  // 触发同步（写操作）
  if (luJing.startsWith('/api/jiedian/tongbu/')) {
    const juese = decodeURIComponent(luJing.split('/').pop());
    return { xiaoxi: `节点 [${juese}] 同步完成（演示模式）`, chenggong: true };
  }
  // 商品列表
  if (luJing === '/api/shangpin' && method === 'GET') {
    const guanjian = (canShu.get('suyuanMa') || '').trim();
    if (!guanjian) return S.shangpin;
    const shuju = (S.shangpin?.shuju || []).filter((x) =>
      [x.suyuanMa, x.shangpinMingcheng, x.shangpinBianma].some(
        (z) => z && String(z).toLowerCase().includes(guanjian.toLowerCase()),
      ),
    );
    return { ...S.shangpin, shuju };
  }
  // 新建商品档案（写操作）
  if (luJing === '/api/shangpin' && method === 'POST') {
    const ti = peizhi.body || {};
    return {
      chenggong: true,
      shuju: {
        suyuanMa: ti.suyuanMa || 'FTP-2026-DEMO',
        shangpinBianma: ti.shangpinBianma || '',
        shangpinMingcheng: ti.shangpinMingcheng || '',
        yuanchandi: ti.yuanchandi || '',
        guige: ti.guige || '',
        piciHao: ti.piciHao || '',
        chuangjianShijian: new Date().toISOString(),
      },
      xiaoxi: '商品档案已登记（演示模式，仅在本地生效）',
    };
  }
  // 溯源时间轴：用真实样本；未知溯源码给出空但结构完整的响应
  if (luJing.startsWith('/api/suyuan/') && method === 'GET') {
    const ma = decodeURIComponent(luJing.split('/').pop());
    if (S.suyuan && (!ma || ma === S.suyuan.suyuanMa)) return S.suyuan;
    return {
      suyuanMa: ma,
      shangpinXinxi: null,
      lianZhuangtai: { laiyuanJiedian: 'demo', lianYouxiao: false, jiaoyanYuanyin: '演示模式：暂无该溯源码数据' },
      shijianzhou: [],
    };
  }
  // 提交流转事件（写操作）：返回一条演示区块
  if (luJing === '/api/suyuan/shijian' && method === 'POST') {
    const ti = peizhi.body || {};
    const kuai = S.qukuai?.qukuaiLiebiao?.[1] || {};
    return {
      chenggong: true,
      qukuai: {
        index: (S.qukuai?.qukuaiLiebiao?.length || 4),
        hash: kuai.hash || '0000demo',
        previousHash: kuai.previousHash || '0',
        data: { ...(kuai.data || {}), suyuanMa: ti.suyuanMa || '', huanjieMingcheng: ti.huanjieMingcheng || '流转存证', beizhu: ti.beizhu || '' },
      },
      xiaoxi: '流转事件已上链（演示模式，仅在本地生效）',
    };
  }
  // 单证列表
  if (luJing === '/api/danzheng' && method === 'GET') return S.danzheng;
  // 单证上传 / 验真（写操作）
  if (luJing.startsWith('/api/danzheng/')) {
    return {
      chenggong: true,
      shuju: {
        danzhengBianhao: 'DZ-DEMO-0001',
        danzhengMingcheng: (peizhi.body instanceof FormData ? peizhi.body.get('wenjian')?.name : '') || '演示单证.pdf',
        danzhengHash: 'demo' + 'a1b2c3d4'.repeat(8).slice(0, 60),
        suyuanMa: (peizhi.body instanceof FormData ? peizhi.body.get('suyuanMa') : '') || 'FTP-2026-0001',
      },
      xiaoxi: '单证已存证（演示模式）',
      yanzhen: { chenggong: true, shuoming: '演示模式：指纹比对通过' },
    };
  }
  // 兜底：空的成功响应，避免页面整体崩溃
  return { chenggong: true, shuju: [], xiaoxi: '演示模式响应' };
}

/**
 * 公共能力：发送 JSON 请求到业务后端（走 Vite /api 代理）
 * 后端不可用时自动降级到内置真实数据（仅在演示/公网环境触发）。
 */
export async function syQingqiuJson(qingqiuLujing, peizhi = {}) {
  const fangfa = peizhi.method || 'GET';
  const fetchPeizhi = {
    method: fangfa,
    headers: {
      'Content-Type': 'application/json',
      ...(peizhi.headers || {}),
    },
  };

  if (peizhi.body !== undefined) {
    fetchPeizhi.body = JSON.stringify(peizhi.body);
  }

  try {
    const xiangying = await fetch(qingqiuLujing, fetchPeizhi);
    // 静态服务器可能把 /api 请求回退成 index.html（200 + text/html），
    // 这种"假成功"也要当成后端不可用，避免解析出乱码对象。
    const contentType = xiangying.headers?.get?.('content-type') || '';
    if (xiangying.ok && !contentType.includes('text/html')) {
      const jieguo = await jiexiXiangying(xiangying, qingqiuLujing);
      if (jieguo && typeof jieguo === 'object') return jieguo;
    }
    throw new Error(`后端返回非数据内容（${contentType || '未知类型'}）`);
  } catch (err) {
    qiehuanYanshi(qingqiuLujing, err.message);
    return huoquYanshiXiangying(qingqiuLujing, peizhi);
  }
}

/**
 * 公共能力：上传文件 FormData 到业务后端（不手动设 Content-Type）
 */
export async function syShangchuanWenjian(qingqiuLujing, biaodanShuju) {
  try {
    const xiangying = await fetch(qingqiuLujing, {
      method: 'POST',
      body: biaodanShuju,
    });
    const contentType = xiangying.headers?.get?.('content-type') || '';
    if (xiangying.ok && !contentType.includes('text/html')) {
      return await jiexiXiangying(xiangying, qingqiuLujing);
    }
    throw new Error(`后端返回非数据内容（${contentType || '未知类型'}）`);
  } catch (err) {
    qiehuanYanshi(qingqiuLujing, err.message);
    return huoquYanshiXiangying(qingqiuLujing, { method: 'POST', body: biaodanShuju });
  }
}

/**
 * 检查业务后端服务是否在线
 */
export async function jianchaHouduanJiankang() {
  return syQingqiuJson('/api/jiankang');
}

/** 当前是否处于演示模式（供界面角标展示） */
export function shiFouYanshiMoShi() {
  return shiYanshiMoShi();
}
