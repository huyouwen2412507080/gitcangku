/**
 * 生成离线演示数据模块。
 * 从运行中的后端接口抓取真实账本数据，写入 src/api/demoShuju.js，
 * 让部署到公网、没有后端的情况下前端仍能展示完整的真实内容。
 */
import fs from 'node:fs';
import path from 'node:path';

const JICHU = process.env.DEMO_API || 'http://127.0.0.1:4000';
const lumen = (url) =>
  fetch(url)
    .then((r) => r.json())
    .catch((e) => {
      console.error('抓取失败:', url, e.message);
      return null;
    });

async function zhu() {
  const [jiankang, zhuangtai, qukuai, shangpin, danzheng, suyuan] = await Promise.all([
    lumen(`${JICHU}/api/jiankang`),
    lumen(`${JICHU}/api/jiedian/zhuangtai`),
    lumen(`${JICHU}/api/jiedian/qukuai`),
    lumen(`${JICHU}/api/shangpin`),
    lumen(`${JICHU}/api/danzheng`),
    lumen(`${JICHU}/api/suyuan/FTP-2026-0001`),
  ]);

  const neiRong = `/**
 * 离线演示数据 —— 由 scripts/generate-demo-data.js 从真实后端抓取生成。
 * 公网部署无后端时，请求层会自动回退到这里的数据，保证展示内容真实完整。
 * 请勿手工编辑；需要更新时重新运行生成脚本。
 */
export const YANSHI_SHUJU = ${JSON.stringify(
    { jiankang, zhuangtai, qukuai, shangpin, danzheng, suyuan },
    null,
    2,
  )};
`;

  const mudi = path.resolve('src/api/demoShuju.js');
  fs.writeFileSync(mudi, neiRong, 'utf8');
  console.log('已生成:', mudi, `(${neiRong.length} 字节)`);
  console.log(
    '数据概览:',
    `节点 ${zhuangtai?.jiedianLiebiao?.length || 0} / 区块 ${qukuai?.qukuaiLiebiao?.length || 0} / 商品 ${shangpin?.shuju?.length || 0} / 时间轴 ${suyuan?.shijianzhou?.length || 0}`,
  );
}

zhu();
