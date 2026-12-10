/**
 * 离线演示数据 —— 由 scripts/generate-demo-data.js 从真实后端抓取生成。
 * 公网部署无后端时，请求层会自动回退到这里的数据，保证展示内容真实完整。
 * 请勿手工编辑；需要更新时重新运行生成脚本。
 */
export const YANSHI_SHUJU = {
  "jiankang": {
    "zhuangtai": "ok",
    "fuwu": "自贸港跨境溯源业务后端"
  },
  "zhuangtai": {
    "quanwangYizhi": true,
    "jiedianLiebiao": [
      {
        "juese": "gongyingshang",
        "mingcheng": "海外供应商",
        "apiDizhi": "http://127.0.0.1:3001",
        "zaixian": true,
        "p2pPort": 2727,
        "apiPort": 3001,
        "blockCount": 4,
        "latestHash": "0000d2e2bdb957230ccec4dc219490f96fd862479889ccf52fe3043070afdcf9",
        "valid": true,
        "peerCount": 2,
        "invalidIndex": -1,
        "jiaoyanYuanyin": "区块链校验通过，所有区块完整未被篡改"
      },
      {
        "juese": "wuliu",
        "mingcheng": "保税物流仓",
        "apiDizhi": "http://127.0.0.1:3002",
        "zaixian": true,
        "p2pPort": 2728,
        "apiPort": 3002,
        "blockCount": 4,
        "latestHash": "0000d2e2bdb957230ccec4dc219490f96fd862479889ccf52fe3043070afdcf9",
        "valid": true,
        "peerCount": 2,
        "invalidIndex": -1,
        "jiaoyanYuanyin": "区块链校验通过，所有区块完整未被篡改"
      },
      {
        "juese": "haiguan",
        "mingcheng": "自贸港海关",
        "apiDizhi": "http://127.0.0.1:3003",
        "zaixian": true,
        "p2pPort": 2729,
        "apiPort": 3003,
        "blockCount": 4,
        "latestHash": "0000d2e2bdb957230ccec4dc219490f96fd862479889ccf52fe3043070afdcf9",
        "valid": true,
        "peerCount": 2,
        "invalidIndex": -1,
        "jiaoyanYuanyin": "区块链校验通过，所有区块完整未被篡改"
      }
    ]
  },
  "qukuai": {
    "laiyuanJiedian": "haiguan",
    "laiyuanMingcheng": "自贸港海关",
    "lianYouxiao": true,
    "qukuaiLiebiao": [
      {
        "index": 0,
        "previousHash": "0",
        "timestamp": 1508270000000,
        "data": "first block",
        "hash": "000b46a619521114027f1ec029fb1c2183dc8605cc7faf8a8a8a92fb828df7ab",
        "nonce": 1030
      },
      {
        "index": 1,
        "previousHash": "000b46a619521114027f1ec029fb1c2183dc8605cc7faf8a8a8a92fb828df7ab",
        "timestamp": 1795683497615,
        "data": {
          "shijianBianhao": "EVT-1795683497593",
          "suyuanMa": "FTP-2026-0001",
          "shangpinBianma": "SP-2026-0001",
          "shangpinMingcheng": "澳洲进口成人奶粉",
          "huanjie": "chuchang_beian",
          "huanjieMingcheng": "出厂备案",
          "caozuoJuese": "gongyingshang",
          "didian": "墨尔本工厂",
          "danzhengMingcheng": "",
          "danzhengHash": "",
          "beizhu": "原厂出厂质检合格",
          "shijianchuo": 1795683497593,
          "gongyao": "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA3kaGLDZ+nvFvOf38g9wTmx8CL1LUt7n6cB1Wl0zbEAI=\n-----END PUBLIC KEY-----\n",
          "qianming": "Wfgnbgjytmj14Ek/O5EM2z4lkdbRmTmIzuId3LvQD+4lpa5B1omYGpWgSmfbkkuVGun5ifgD7qiPraLcfK8LBg=="
        },
        "hash": "0000d831081289b672d04bb3a21120c4f3d831a27c5f1ea26395c7ee7ef35e5a",
        "nonce": 2377
      },
      {
        "index": 2,
        "previousHash": "0000d831081289b672d04bb3a21120c4f3d831a27c5f1ea26395c7ee7ef35e5a",
        "timestamp": 1795683503281,
        "data": {
          "shijianBianhao": "EVT-1795683503270",
          "suyuanMa": "FTP-2026-0001",
          "shangpinBianma": "SP-2026-0001",
          "shangpinMingcheng": "澳洲进口成人奶粉",
          "huanjie": "baoshui_ruku",
          "huanjieMingcheng": "自贸港保税入库",
          "caozuoJuese": "wuliu",
          "didian": "海口自贸港保税仓",
          "danzhengMingcheng": "",
          "danzhengHash": "",
          "beizhu": "",
          "shijianchuo": 1795683503270,
          "gongyao": "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAuBbd2l4B541/8FEJoiXLJwM/SKn5SV3m3ofZ5wMoegk=\n-----END PUBLIC KEY-----\n",
          "qianming": "5ZtsN5WT7/vkeLhrgpfq3DOsveruenBN1jpEcaltBMwtU5kjIJyrmjPdhi9I5FpvZGMkyy9KBpKJCQKEkW2ODA=="
        },
        "hash": "0002f1921df5601e0d9109c8efa742717f98bd47cf9e0531e5dba1ba70ec872c",
        "nonce": 461
      },
      {
        "index": 3,
        "previousHash": "0002f1921df5601e0d9109c8efa742717f98bd47cf9e0531e5dba1ba70ec872c",
        "timestamp": 1795683503341,
        "data": {
          "shijianBianhao": "EVT-1795683503332",
          "suyuanMa": "FTP-2026-0001",
          "shangpinBianma": "SP-2026-0001",
          "shangpinMingcheng": "澳洲进口成人奶粉",
          "huanjie": "haiguan_fangxing",
          "huanjieMingcheng": "自贸港海关查验放行",
          "caozuoJuese": "haiguan",
          "didian": "海口综合保税区查验场",
          "danzhengMingcheng": "",
          "danzhengHash": "",
          "beizhu": "",
          "shijianchuo": 1795683503332,
          "gongyao": "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAR/Ef6Hx02pfOYpbRQ6+u17hnOcUSkJW9auruQW/zBZA=\n-----END PUBLIC KEY-----\n",
          "qianming": "kjIL9LStMVH6b49tydbB9NkRvLWpzPPRF0rLZygD7O55J3XnHmz+hXL3mA1NfHiK0W6m513zqB8dp3Q/kAveCw=="
        },
        "hash": "0000d2e2bdb957230ccec4dc219490f96fd862479889ccf52fe3043070afdcf9",
        "nonce": 144
      }
    ]
  },
  "shangpin": {
    "shuju": [
      {
        "suyuanMa": "FTP-2026-0001",
        "shangpinBianma": "SP-2026-0001",
        "shangpinMingcheng": "澳洲进口成人奶粉",
        "yuanchandi": "澳大利亚",
        "guige": "900g/罐",
        "piciHao": "BATCH-20261126",
        "chuangjianShijian": "2026-11-26T08:58:10.339Z"
      }
    ]
  },
  "danzheng": {
    "shuju": []
  },
  "suyuan": {
    "suyuanMa": "FTP-2026-0001",
    "shangpinXinxi": {
      "suyuanMa": "FTP-2026-0001",
      "shangpinBianma": "SP-2026-0001",
      "shangpinMingcheng": "澳洲进口成人奶粉",
      "yuanchandi": "澳大利亚",
      "guige": "900g/罐",
      "piciHao": "BATCH-20261126",
      "chuangjianShijian": "2026-11-26T08:58:10.339Z"
    },
    "lianZhuangtai": {
      "laiyuanJiedian": "haiguan",
      "laiyuanMingcheng": "自贸港海关",
      "lianYouxiao": true,
      "jiaoyanYuanyin": "区块链校验通过，所有区块完整未被篡改",
      "zongQukuaiShu": 4
    },
    "shijianzhou": [
      {
        "qukuaiSuoyin": 1,
        "qukuaiHash": "0000d831081289b672d04bb3a21120c4f3d831a27c5f1ea26395c7ee7ef35e5a",
        "qianYikuaiHash": "000b46a619521114027f1ec029fb1c2183dc8605cc7faf8a8a8a92fb828df7ab",
        "chukuaiShijian": 1795683497615,
        "shijianBianhao": "EVT-1795683497593",
        "suyuanMa": "FTP-2026-0001",
        "shangpinBianma": "SP-2026-0001",
        "shangpinMingcheng": "澳洲进口成人奶粉",
        "huanjie": "chuchang_beian",
        "huanjieMingcheng": "出厂备案",
        "caozuoJuese": "gongyingshang",
        "jueseMingcheng": "海外供应商",
        "didian": "墨尔本工厂",
        "danzhengMingcheng": "",
        "danzhengHash": "",
        "beizhu": "原厂出厂质检合格",
        "shijianchuo": 1795683497593,
        "youQianming": true,
        "qianmingYouxiao": true,
        "qianmingShuoming": "Ed25519 签名验真通过"
      },
      {
        "qukuaiSuoyin": 2,
        "qukuaiHash": "0002f1921df5601e0d9109c8efa742717f98bd47cf9e0531e5dba1ba70ec872c",
        "qianYikuaiHash": "0000d831081289b672d04bb3a21120c4f3d831a27c5f1ea26395c7ee7ef35e5a",
        "chukuaiShijian": 1795683503281,
        "shijianBianhao": "EVT-1795683503270",
        "suyuanMa": "FTP-2026-0001",
        "shangpinBianma": "SP-2026-0001",
        "shangpinMingcheng": "澳洲进口成人奶粉",
        "huanjie": "baoshui_ruku",
        "huanjieMingcheng": "自贸港保税入库",
        "caozuoJuese": "wuliu",
        "jueseMingcheng": "保税物流仓",
        "didian": "海口自贸港保税仓",
        "danzhengMingcheng": "",
        "danzhengHash": "",
        "beizhu": "",
        "shijianchuo": 1795683503270,
        "youQianming": true,
        "qianmingYouxiao": true,
        "qianmingShuoming": "Ed25519 签名验真通过"
      },
      {
        "qukuaiSuoyin": 3,
        "qukuaiHash": "0000d2e2bdb957230ccec4dc219490f96fd862479889ccf52fe3043070afdcf9",
        "qianYikuaiHash": "0002f1921df5601e0d9109c8efa742717f98bd47cf9e0531e5dba1ba70ec872c",
        "chukuaiShijian": 1795683503341,
        "shijianBianhao": "EVT-1795683503332",
        "suyuanMa": "FTP-2026-0001",
        "shangpinBianma": "SP-2026-0001",
        "shangpinMingcheng": "澳洲进口成人奶粉",
        "huanjie": "haiguan_fangxing",
        "huanjieMingcheng": "自贸港海关查验放行",
        "caozuoJuese": "haiguan",
        "jueseMingcheng": "自贸港海关",
        "didian": "海口综合保税区查验场",
        "danzhengMingcheng": "",
        "danzhengHash": "",
        "beizhu": "",
        "shijianchuo": 1795683503332,
        "youQianming": true,
        "qianmingYouxiao": true,
        "qianmingShuoming": "Ed25519 签名验真通过"
      }
    ],
    "tongji": {
      "zongJiluShu": 3,
      "danzhengShu": 0,
      "yiQianmingShu": 3
    }
  }
};
