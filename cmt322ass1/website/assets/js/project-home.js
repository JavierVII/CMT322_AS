// Original homepage summary; verified references are listed on project.html.
const words = {
  en: {
    title: 'Penang’s Mutiara Line',
    introduction: 'The planned light rail line will link Penang International Airport, Bayan Lepas and George Town with Penang Sentral on the mainland, supporting everyday journeys and connections to KTM Komuter and ETS.',
    information: 'About the project',
    mapTitle: 'See the whole line in context',
    mapIntroduction: 'Start with the line diagram, then explore the street map to see the surrounding area. The street map needs an internet connection.',
    mapAction: 'Explore the line map'
  },
  ms: {
    title: 'Laluan Mutiara Pulau Pinang',
    introduction: 'Laluan rel ringan yang dirancang akan menghubungkan Lapangan Terbang Antarabangsa Pulau Pinang, Bayan Lepas dan George Town dengan Penang Sentral di tanah besar, bagi perjalanan harian serta sambungan ke KTM Komuter dan ETS.',
    information: 'Tentang projek',
    mapTitle: 'Kenali keseluruhan laluan',
    mapIntroduction: 'Mulakan dengan rajah laluan, kemudian terokai peta jalan untuk melihat kawasan sekitar. Peta jalan memerlukan sambungan internet.',
    mapAction: 'Terokai peta laluan'
  },
  'zh-Hans': {
    title: '槟城珍珠线轻轨',
    introduction: '规划中的轻轨将串联槟城国际机场、峇六拜与乔治市，并连接大陆的 Penang Sentral，服务日常通勤及机场出行，衔接 KTM Komuter 与 ETS 铁路。',
    information: '了解工程',
    mapTitle: '从全线看见槟城',
    mapIntroduction: '先查看全线示意，再探索街道地图，了解线路与周边环境的位置关系。街道地图需要联网。',
    mapAction: '探索线路地图'
  },
  'zh-Hant': {
    title: '檳城珍珠線輕軌',
    introduction: '規劃中的輕軌將串聯檳城國際機場、峇六拜與喬治市，並連接大陸的 Penang Sentral，服務日常通勤及機場出行，銜接 KTM Komuter 與 ETS 鐵路。',
    information: '了解工程',
    mapTitle: '從全線看見檳城',
    mapIntroduction: '先查看全線示意，再探索街道地圖，了解路線與周邊環境的位置關係。街道地圖需要連線。',
    mapAction: '探索路線地圖'
  }
};

export function projectHomeText(language) {
  return words[language] || words.en;
}
