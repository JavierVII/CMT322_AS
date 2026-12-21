// Public task shortcuts, not account roles or permissions.
const words = {
  en: {
    title: 'Services for the community',
    residents: 'Local residents',
    residentsText: 'Check work schedules near your home and raise concerns about noise or access.',
    residentsNotices: 'Check construction notices',
    residentsFeedback: 'Share a neighbourhood concern',
    travellers: 'Commuters & visitors',
    travellersText: 'Check affected roads, vehicle diversions and walking connections before your journey.',
    travellersMap: 'View access routes',
    travellersNotices: 'Read travel notices',
    businesses: 'Businesses & customers',
    businessesText: 'Find shop hours and entrance information, or raise a problem reaching a business.',
    businessesDirectory: 'Find shops & entrances',
    businessesFeedback: 'Report an access issue'
  },
  ms: {
    title: 'Perkhidmatan untuk komuniti',
    residents: 'Penduduk setempat',
    residentsText: 'Semak jadual kerja berhampiran rumah dan kemukakan masalah bunyi bising atau akses.',
    residentsNotices: 'Semak notis pembinaan',
    residentsFeedback: 'Kongsi masalah kejiranan',
    travellers: 'Pengulang-alik & pelawat',
    travellersText: 'Semak jalan terjejas, lencongan kenderaan dan laluan pejalan kaki sebelum perjalanan.',
    travellersMap: 'Lihat laluan akses',
    travellersNotices: 'Baca notis perjalanan',
    businesses: 'Peniaga & pelanggan',
    businessesText: 'Cari waktu perniagaan dan maklumat pintu masuk, atau laporkan masalah akses ke premis.',
    businessesDirectory: 'Cari kedai & pintu masuk',
    businessesFeedback: 'Laporkan masalah akses'
  },
  'zh-Hans': {
    title: '社区服务',
    residents: '附近居民',
    residentsText: '了解家附近的施工安排，反映噪音、出入等生活影响。',
    residentsNotices: '查看施工公告',
    residentsFeedback: '反映身边的问题',
    travellers: '通勤与到访',
    travellersText: '出发前查看受影响道路、车辆绕行和行人通道。',
    travellersMap: '查看通行地图',
    travellersNotices: '阅读出行公告',
    businesses: '沿线商家与顾客',
    businessesText: '查询商家营业与入口安排，反映到店出入遇到的问题。',
    businessesDirectory: '查找商家与入口',
    businessesFeedback: '反馈出入问题'
  },
  'zh-Hant': {
    title: '社區服務',
    residents: '附近居民',
    residentsText: '了解家附近的施工安排，反映噪音、出入等生活影響。',
    residentsNotices: '查看施工公告',
    residentsFeedback: '反映身邊的問題',
    travellers: '通勤與到訪',
    travellersText: '出發前查看受影響道路、車輛繞行和行人通道。',
    travellersMap: '查看通行地圖',
    travellersNotices: '閱讀出行公告',
    businesses: '沿線商家與顧客',
    businessesText: '查詢商家營業與入口安排，反映到店出入遇到的問題。',
    businessesDirectory: '查找商家與入口',
    businessesFeedback: '回饋出入問題'
  }
};

export const homeServiceText = locale => words[locale] ?? words.en;
