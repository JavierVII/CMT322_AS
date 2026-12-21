// Presentation copy based on the existing route-data.js station catalogue and
// project-content.js research. These are planned connections, not service,
// final-station-position or walking-access claims. Photo captions are kept
// separate from station descriptions so each can match its selected image.
export const projectExploreContent = {
  en: {
    overviewTitle: 'Explore the planned line',
    introduction: 'Follow the shared island corridor to Macallum, where the route branches towards KOMTAR and Penang Sentral. Select a station to explore its surroundings.',
    legend: {
      standard: 'Planned station',
      provisional: 'Provisional station',
      interchange: 'Planned interchange'
    },
    replay: 'Replay the line animation',
    pause: 'Pause the line animation',
    play: 'Play the line animation',
    selectStation: 'Select a station',
    nearbyPlaces: 'Nearby places',
    nearbyUnavailable: 'No nearby places are listed for this station yet.',
    stationContext: 'Station surroundings',
    routeNote: 'Route diagram · not a final engineering alignment',
    routeCount: '20 stations + 2 provisional',
    placesTitle: 'Places along the line',
    placesIntro: 'Explore the airport, industrial areas, university surroundings and city destinations connected by the planned route.',
    placeLabel: 'Featured place',
    stationMapAction: 'View this station on the map',
    placeMapAction: 'Explore this area on the map',
    routeMapAction: 'Open the full line map',
    viewPlaces: 'Explore places along the line'
  },
  ms: {
    overviewTitle: 'Terokai laluan yang dirancang',
    introduction: 'Ikuti koridor bersama di pulau hingga Macallum, sebelum laluan bercabang ke KOMTAR dan Penang Sentral. Pilih stesen untuk mengenali kawasan sekitarnya.',
    legend: {
      standard: 'Stesen yang dirancang',
      provisional: 'Stesen provisional',
      interchange: 'Pertukaran yang dirancang'
    },
    replay: 'Main semula animasi laluan',
    pause: 'Jeda animasi laluan',
    play: 'Mainkan animasi laluan',
    selectStation: 'Pilih stesen',
    nearbyPlaces: 'Tempat berdekatan',
    nearbyUnavailable: 'Tempat berdekatan bagi stesen ini belum disenaraikan.',
    stationContext: 'Kawasan sekitar stesen',
    routeNote: 'Rajah laluan · bukan jajaran kejuruteraan muktamad',
    routeCount: '20 stesen + 2 stesen provisional',
    placesTitle: 'Tempat sepanjang laluan',
    placesIntro: 'Kenali lapangan terbang, kawasan perindustrian, persekitaran universiti dan destinasi bandar yang dihubungkan oleh laluan yang dirancang.',
    placeLabel: 'Tempat pilihan',
    stationMapAction: 'Lihat stesen ini pada peta',
    placeMapAction: 'Terokai kawasan ini pada peta',
    routeMapAction: 'Buka peta laluan penuh',
    viewPlaces: 'Terokai tempat sepanjang laluan'
  },
  'zh-Hans': {
    overviewTitle: '探索规划线路',
    introduction: '沿岛内共线走廊来到 Macallum，再分别前往 KOMTAR 与 Penang Sentral。选择车站，了解沿线周边地点。',
    legend: {
      standard: '规划车站',
      provisional: '暂定车站',
      interchange: '规划换乘站'
    },
    replay: '重播线路动画',
    pause: '暂停线路动画',
    play: '播放线路动画',
    selectStation: '选择车站',
    nearbyPlaces: '周边地点',
    nearbyUnavailable: '暂未收录此站的周边地点。',
    stationContext: '车站周边',
    routeNote: '线路关系示意 · 非最终工程线位',
    routeCount: '20 个车站 + 2 个暂定站',
    placesTitle: '沿线主要地点',
    placesIntro: '从机场、工业区与大学周边，到城市中心，了解规划线路串联的不同生活场景。',
    placeLabel: '重点地点',
    stationMapAction: '在地图查看此站',
    placeMapAction: '在地图探索此区域',
    routeMapAction: '打开全线地图',
    viewPlaces: '探索沿线地点'
  },
  'zh-Hant': {
    overviewTitle: '探索規劃路線',
    introduction: '沿島內共線走廊來到 Macallum，再分別前往 KOMTAR 與 Penang Sentral。選擇車站，了解沿線周邊地點。',
    legend: {
      standard: '規劃車站',
      provisional: '暫定車站',
      interchange: '規劃轉乘站'
    },
    replay: '重播路線動畫',
    pause: '暫停路線動畫',
    play: '播放路線動畫',
    selectStation: '選擇車站',
    nearbyPlaces: '周邊地點',
    nearbyUnavailable: '暫未收錄此站的周邊地點。',
    stationContext: '車站周邊',
    routeNote: '路線關係示意 · 非最終工程線位',
    routeCount: '20 個車站 + 2 個暫定站',
    placesTitle: '沿線主要地點',
    placesIntro: '從機場、工業區與大學周邊，到城市中心，了解規劃路線串聯的不同生活場景。',
    placeLabel: '重點地點',
    stationMapAction: '在地圖查看此站',
    placeMapAction: '在地圖探索此區域',
    routeMapAction: '開啟全線地圖',
    viewPlaces: '探索沿線地點'
  }
};

export const projectPlaces = [
  {
    stationId: 'S03',
    title: {
      en: 'Penang International Airport',
      ms: 'Lapangan Terbang Antarabangsa Pulau Pinang',
      'zh-Hans': '槟城国际机场',
      'zh-Hant': '檳城國際機場'
    },
    description: {
      en: 'Penang International Airport is a key southern destination in the planned Mutiara Line network. S03 introduces the airport section before the route continues through Bayan Lepas towards the city.',
      ms: 'Lapangan Terbang Antarabangsa Pulau Pinang ialah destinasi utama di bahagian selatan rangkaian Laluan Mutiara yang dirancang. S03 menandakan bahagian lapangan terbang sebelum laluan diteruskan melalui Bayan Lepas menuju ke bandar.',
      'zh-Hans': '槟城国际机场是珍珠线规划网络南部的重要目的地。S03 对应机场一带，线路由此经过峇六拜，继续向城市方向延伸。',
      'zh-Hant': '檳城國際機場是珍珠線規劃網絡南部的重要目的地。S03 對應機場一帶，路線由此經過峇六拜，繼續向城市方向延伸。'
    },
    caption: {
      en: 'Airport terminal and runway from above',
      ms: 'Pemandangan udara terminal dan landasan lapangan terbang',
      'zh-Hans': '机场航站楼与跑道航拍',
      'zh-Hant': '機場航站樓與跑道航拍'
    }
  },
  {
    stationId: 'S05',
    title: {
      en: 'Bayan Lepas Free Industrial Zone',
      ms: 'Zon Perindustrian Bebas Bayan Lepas',
      'zh-Hans': '峇六拜自由工业区',
      'zh-Hant': '峇六拜自由工業區'
    },
    description: {
      en: 'The planned southern corridor links the Bayan Lepas industrial area with the airport and communities farther north. S05 FIZ South provides a starting point for exploring this part of the line.',
      ms: 'Koridor selatan yang dirancang menghubungkan kawasan perindustrian Bayan Lepas dengan lapangan terbang dan komuniti di sebelah utara. S05 FIZ South menjadi titik permulaan untuk menerokai bahagian laluan ini.',
      'zh-Hans': '规划南部走廊串联峇六拜工业区、机场及北面的沿线社区。选择 S05 FIZ South，可从这里了解线路的工业区段。',
      'zh-Hant': '規劃南部走廊串聯峇六拜工業區、機場及北面的沿線社區。選擇 S05 FIZ South，可從這裡了解路線的工業區段。'
    },
    caption: {
      en: 'Roads and factory buildings in Bayan Lepas',
      ms: 'Jalan dan bangunan kilang di Bayan Lepas',
      'zh-Hans': '峇六拜工业区的道路与厂房',
      'zh-Hant': '峇六拜工業區的道路與廠房'
    }
  },
  {
    stationId: 'S13',
    title: {
      en: 'Universiti Sains Malaysia',
      ms: 'Universiti Sains Malaysia',
      'zh-Hans': '马来西亚理科大学',
      'zh-Hant': '馬來西亞理科大學'
    },
    description: {
      en: 'Universiti Sains Malaysia (USM) is associated with the planned S13 Jalan Universiti station. On the route diagram, this stop sits between Batu Uban and Gelugor.',
      ms: 'Universiti Sains Malaysia (USM) dikaitkan dengan stesen S13 Jalan Universiti yang dirancang. Dalam rajah laluan, stesen ini terletak antara stesen Batu Uban dengan Gelugor.',
      'zh-Hans': '马来西亚理科大学（USM）是 S13 Jalan Universiti 规划站点关联的主要地点。在线路示意中，该站位于 Batu Uban 与 Gelugor 两站之间。',
      'zh-Hant': '馬來西亞理科大學（USM）是 S13 Jalan Universiti 規劃站點關聯的主要地點。在路線示意中，該站位於 Batu Uban 與 Gelugor 兩站之間。'
    },
    caption: {
      en: 'Dewan Tuanku Syed Putra on USM’s main campus',
      ms: 'Dewan Tuanku Syed Putra di kampus induk USM',
      'zh-Hans': 'USM 主校区的 Dewan Tuanku Syed Putra 礼堂',
      'zh-Hant': 'USM 主校區的 Dewan Tuanku Syed Putra 禮堂'
    }
  },
  {
    stationId: 'S20',
    title: {
      en: 'George Town & KOMTAR',
      ms: 'George Town & KOMTAR',
      'zh-Hans': '乔治市与 KOMTAR',
      'zh-Hant': '喬治市與 KOMTAR'
    },
    description: {
      en: 'KOMTAR is the city-centre destination of the planned branch from Macallum. Places associated with S20 include KOMTAR Tower, 1st Avenue Mall and George Town’s UNESCO World Heritage Site.',
      ms: 'KOMTAR ialah destinasi pusat bandar bagi cabang yang dirancang dari Macallum. Tempat yang dikaitkan dengan S20 termasuk Menara KOMTAR, 1st Avenue Mall dan Tapak Warisan Dunia UNESCO George Town.',
      'zh-Hans': 'KOMTAR 是从 Macallum 分出的规划市中心支线目的地。S20 的关联地点包括 KOMTAR 大厦、1st Avenue 商场和乔治市联合国教科文组织世界遗产区。',
      'zh-Hant': 'KOMTAR 是從 Macallum 分出的規劃市中心支線目的地。S20 的關聯地點包括 KOMTAR 大廈、1st Avenue 商場和喬治市聯合國教科文組織世界遺產區。'
    },
    caption: {
      en: '1st Avenue and George Town’s city blocks from above',
      ms: 'Pemandangan udara 1st Avenue dan kawasan bandar George Town',
      'zh-Hans': '1st Avenue 与乔治市街区航拍',
      'zh-Hant': '1st Avenue 與喬治市街區航拍'
    }
  },
  {
    stationId: 'S31',
    title: {
      en: 'Penang Sentral',
      ms: 'Penang Sentral',
      'zh-Hans': 'Penang Sentral 交通枢纽',
      'zh-Hant': 'Penang Sentral 交通樞紐'
    },
    description: {
      en: 'The planned cross-sea branch reaches Penang Sentral on the mainland. The project identifies connections with KTM Komuter, ETS and the Butterworth Ferry Terminal.',
      ms: 'Cabang rentas laut yang dirancang menuju ke Penang Sentral di tanah besar. Projek ini mengenal pasti sambungan kepada KTM Komuter, ETS dan Terminal Feri Butterworth.',
      'zh-Hans': '规划跨海支线通往大陆地区的 Penang Sentral。工程资料列出与 KTM Komuter、ETS 及北海渡轮码头的衔接。',
      'zh-Hant': '規劃跨海支線通往大陸地區的 Penang Sentral。工程資料列出與 KTM Komuter、ETS 及北海渡輪碼頭的銜接。'
    },
    caption: {
      en: 'Penang Sentral terminal and waterfront',
      ms: 'Terminal Penang Sentral dan kawasan tepi laut',
      'zh-Hans': 'Penang Sentral 交通枢纽与海滨',
      'zh-Hant': 'Penang Sentral 交通樞紐與海濱'
    }
  }
];
