import { geographicStations } from './route-geography.js';
import { roadScenarios } from './demo-road-network.js';

// Course closures and shops are fictional. Road and walking line vertices now use
// saved OSM node/way geometry; the hypothetical work envelope is a designed buffer.
const l = (en, ms, hans, hant) => ({ en, ms, 'zh-Hans': hans, 'zh-Hant': hant });
export const demoAsOf = '2026-10-26'; // Fixed fictional snapshot; never the device's current date.
const demo = { sourceType: 'demo', example: true, asOf: demoAsOf };
const dailyWindow = l('08:00–18:00', '08:00–18:00', '08:00–18:00', '08:00–18:00');
const sourceWindowFor = (start, end) => l(
  `${start} – ${end} · 08:00–18:00`,
  `${start} – ${end} · 08:00–18:00`,
  `${start} – ${end} · 08:00–18:00`,
  `${start} – ${end} · 08:00–18:00`
);

export const demoDataNotice = l(
  'Routes follow OpenStreetMap road and path geometry. Works, dates and businesses are illustrative; access markers are fictional points on that network. Pavements, crossings and step-free access have not been checked on site. This map is not navigation guidance.',
  'Laluan mengikuti geometri jalan dan laluan OpenStreetMap. Kerja, tarikh dan perniagaan ialah contoh; penanda akses ialah titik rekaan pada rangkaian itu. Kaki lima, lintasan dan akses tanpa anak tangga belum diperiksa di lokasi. Peta ini bukan panduan navigasi.',
  '路线参考 OpenStreetMap 道路与步道。施工安排、日期和商家为示例；入口为路网上的虚构接入点。人行道、过街及无障碍条件尚未现场核查，不用于实际导航。',
  '路線參考 OpenStreetMap 道路與步道。施工安排、日期和商家為示例；入口為路網上的虛構接入點。人行道、過街及無障礙條件尚未現場核查，不用於實際導航。'
);

const scenarioSpecs = [
  {
    stationId: 'S07', status: 'inProgress', start: '2026-10-19', end: '2026-11-08',
    title: l('Jalan Tengah · Mayang Pasir access', 'Jalan Tengah · akses Mayang Pasir', 'Jalan Tengah · Mayang Pasir 通行安排', 'Jalan Tengah · Mayang Pasir 通行安排'),
    description: l('A partial closure of Lintang Mayang Pasir 5 is shown, with a diversion via Jalan Mayang Pasir 2, Persiaran Mahsuri and Jalan Mayang Pasir 3. The walking route connects two shop access points.', 'Penutupan sebahagian Lintang Mayang Pasir 5 ditunjukkan, dengan lencongan melalui Jalan Mayang Pasir 2, Persiaran Mahsuri dan Jalan Mayang Pasir 3. Laluan berjalan menghubungkan dua titik akses kedai.', 'Lintang Mayang Pasir 5 局部封闭，车辆绕行经 Jalan Mayang Pasir 2、Persiaran Mahsuri 和 Jalan Mayang Pasir 3。步行路线连接两处商家接入点。', 'Lintang Mayang Pasir 5 局部封閉，車輛繞行經 Jalan Mayang Pasir 2、Persiaran Mahsuri 和 Jalan Mayang Pasir 3。步行路線連接兩處商家接入點。')
  },
  {
    stationId: 'S08', status: 'planned', start: '2026-11-09', end: '2026-11-30',
    title: l('SPICE · Persiaran Mahsuri access', 'SPICE · akses Persiaran Mahsuri', 'SPICE · Persiaran Mahsuri 通行安排', 'SPICE · Persiaran Mahsuri 通行安排'),
    description: l('A short closure is planned on Persiaran Mahsuri. The diversion follows connecting service roads and Jalan Mahsuri; the walking route includes mapped footways. Check each listed business for its opening arrangements.', 'Penutupan pendek dirancang di Persiaran Mahsuri. Lencongan mengikuti jalan perkhidmatan bersambung dan Jalan Mahsuri; laluan berjalan merangkumi laluan pejalan kaki yang dipetakan. Semak aturan operasi setiap perniagaan tersenarai.', 'Persiaran Mahsuri 计划局部封闭，车辆经相连服务道路和 Jalan Mahsuri 绕行；步行路线包含已映射人行路径。各商家的营业安排可在目录中查看。', 'Persiaran Mahsuri 計劃局部封閉，車輛經相連服務道路和 Jalan Mahsuri 繞行；步行路線包含已映射人行路徑。各商家的營業安排可在目錄中查看。')
  },
  {
    stationId: 'S09', status: 'inProgress', start: '2026-10-19', end: '2026-11-16',
    title: l('Bukit Jambul · Relau network connection', 'Bukit Jambul · sambungan rangkaian Relau', 'Bukit Jambul · Relau 路网连接', 'Bukit Jambul · Relau 路網連接'),
    description: l('A short unnamed road section is closed in this arrangement. Vehicles use Jalan Kampung Relau, Lorong Relau 2 and connecting access roads. The walking route takes a shorter connection to the repair shop access point.', 'Satu bahagian jalan pendek tanpa nama ditutup dalam aturan ini. Kenderaan menggunakan Jalan Kampung Relau, Lorong Relau 2 dan jalan akses bersambung. Laluan berjalan menyediakan sambungan lebih pendek ke titik akses kedai pembaikan.', '本安排封闭一小段未命名道路，车辆经 Jalan Kampung Relau、Lorong Relau 2 及相连接入道路绕行。步行路线通过较短连接到达维修商家接入点。', '本安排封閉一小段未命名道路，車輛經 Jalan Kampung Relau、Lorong Relau 2 及相連接入道路繞行。步行路線通過較短連接到達維修商家接入點。')
  },
  {
    stationId: 'S19', status: 'completed', start: '2026-10-01', end: '2026-10-18',
    title: l('Macallum · previous access arrangement', 'Macallum · aturan akses terdahulu', 'Macallum · 过往通行安排', 'Macallum · 過往通行安排'),
    description: l('This archived arrangement retains the closure and diversion via Lintang Macallum 1 and connecting service roads for reference. The walking route follows road corridors; no separate pavement is represented.', 'Aturan terdahulu ini mengekalkan penutupan dan lencongan melalui Lintang Macallum 1 serta jalan perkhidmatan bersambung sebagai rujukan. Laluan berjalan mengikuti koridor jalan; tiada kaki lima berasingan ditunjukkan.', '此过往安排保留封闭路段及经 Lintang Macallum 1、相连服务道路的绕行路线供查阅。步行路线沿道路走廊，不表示设有独立人行道。', '此過往安排保留封閉路段及經 Lintang Macallum 1、相連服務道路的繞行路線供查閱。步行路線沿道路走廊，不表示設有獨立人行道。')
  },
  {
    stationId: 'S20', status: 'planned', start: '2026-11-02', end: '2026-11-23',
    title: l('KOMTAR · Cheong Fatt Tze access', 'KOMTAR · akses Cheong Fatt Tze', 'KOMTAR · Cheong Fatt Tze 通行安排', 'KOMTAR · Cheong Fatt Tze 通行安排'),
    description: l('A partial closure is planned on Jalan Cheong Fatt Tze. Vehicles are routed via Jalan Pintal Tali, Jalan Doktor Lim Chwee Leong and Lebuh Carnarvon. Mapped footways connect the two shop access points shown.', 'Penutupan sebahagian dirancang di Jalan Cheong Fatt Tze. Laluan kenderaan melalui Jalan Pintal Tali, Jalan Doktor Lim Chwee Leong dan Lebuh Carnarvon. Laluan pejalan kaki yang dipetakan menghubungkan dua titik akses kedai yang ditunjukkan.', 'Jalan Cheong Fatt Tze 计划局部封闭，车辆经 Jalan Pintal Tali、Jalan Doktor Lim Chwee Leong 和 Lebuh Carnarvon 绕行。已映射人行路径连接图中的两处商家接入点。', 'Jalan Cheong Fatt Tze 計劃局部封閉，車輛經 Jalan Pintal Tali、Jalan Doktor Lim Chwee Leong 和 Lebuh Carnarvon 繞行。已映射人行路徑連接圖中的兩處商家接入點。')
  }
];

const roadTerms = {
  service: l('unnamed service road', 'jalan perkhidmatan tanpa nama', '未命名服务道路', '未命名服務道路'),
  unclassified: l('unnamed road', 'jalan tanpa nama', '未命名道路', '未命名道路'),
  tertiary_link: l('unnamed road connector', 'penyambung jalan tanpa nama', '未命名道路连接段', '未命名道路連接段'),
  footway: l('mapped footway', 'laluan pejalan kaki yang dipetakan', '已映射人行路径', '已映射人行路徑'),
  cycleway: l('mapped cycleway segment', 'segmen laluan basikal yang dipetakan', '已映射自行车路径段', '已映射自行車路徑段'),
  path: l('mapped path', 'laluan yang dipetakan', '已映射路径', '已映射路徑')
};
const locales = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
const namedRoute = route => Object.fromEntries(locales.map(code => [code, route.wayNames.map(name => name.startsWith('OSM ') ? (roadTerms[name.slice(4)]?.[code] ?? roadTerms.unclassified[code]) : name).join(' → ')]));
function closureName(network) {
  const tags = network.ways[network.closedSegment.steps[0].wayId].tags;
  return tags.name ? l(tags.name,tags.name,tags.name,tags.name) : (roadTerms[tags.highway] ?? roadTerms.unclassified);
}
function accessText(network, historical) {
  const closure = closureName(network), vehicle = namedRoute(network.detour), walking = namedRoute(network.pedestrian);
  const prefix = historical ? l('Previous route', 'Laluan terdahulu', '过往路线', '過往路線') : l('Route reference', 'Rujukan laluan', '路线参考', '路線參考');
  return {
    vehicle: l(`${prefix.en}: closure on ${closure.en}; amber diversion via ${vehicle.en}.`, `${prefix.ms}: penutupan di ${closure.ms}; lencongan ambar melalui ${vehicle.ms}.`, `${prefix['zh-Hans']}：封闭路段为${closure['zh-Hans']}；橙色绕行路线经${vehicle['zh-Hans']}。`, `${prefix['zh-Hant']}：封閉路段為${closure['zh-Hant']}；橙色繞行路線經${vehicle['zh-Hant']}。`),
    pedestrian: l(`The teal route follows ${walking.en}. ${network.notes.dedicatedFootMetres === 0 ? 'It uses road corridors throughout; no separate pavement is represented.' : 'It combines mapped footways and road corridors; a separate pavement is not established along every section.'}`, `Laluan hijau kebiruan mengikuti ${walking.ms}. ${network.notes.dedicatedFootMetres === 0 ? 'Ia menggunakan koridor jalan sepenuhnya; tiada kaki lima berasingan ditunjukkan.' : 'Ia menggabungkan laluan pejalan kaki dan koridor jalan; kaki lima berasingan belum dipastikan di setiap segmen.'}`, `青色路线沿${walking['zh-Hans']}。${network.notes.dedicatedFootMetres === 0 ? '全程沿道路走廊，不表示有独立人行道。' : '路线结合已映射步道与道路走廊，未确认各段均有独立人行道。'}`, `青色路線沿${walking['zh-Hant']}。${network.notes.dedicatedFootMetres === 0 ? '全程沿道路走廊，不表示有獨立人行道。' : '路線結合已映射步道與道路走廊，未確認各段均有獨立人行道。'}`)
  };
}

export const demoScenarios = scenarioSpecs.map(spec => {
  const reference = geographicStations.find(station => station.id === spec.stationId);
  const network = roadScenarios[spec.stationId];
  if (!reference?.coordinates || !network) throw new Error(`Missing saved course network: ${spec.stationId}`);
  const access = accessText(network, spec.status === 'completed');
  return {
    ...demo, id: `DEMO-${spec.stationId}`, stationId: spec.stationId, stationIds: [spec.stationId],
    name: spec.title, title: spec.title, summary: spec.description, description: spec.description,
    status: spec.status, impactStartAt: spec.start, impactEndAt: spec.end, expectedCompletionAt: spec.end,
    dailyWindow, sourceWindow: sourceWindowFor(spec.start, spec.end), locationText: l(reference.name, reference.name, reference.name, reference.name),
    vehicleAccess: access.vehicle, roadAccess: access.vehicle, pedestrianAccess: access.pedestrian,
    businessAccess: l('Shop access points connect to the teal walking route. Select a business marker to see its opening hours and access arrangements.', 'Titik akses kedai bersambung dengan laluan berjalan hijau kebiruan. Pilih penanda perniagaan untuk melihat waktu operasi dan aturan aksesnya.', '商家接入点连接青色步行路线。选择商家标记可查看营业时间与出入安排。', '商家接入點連接青色步行路線。選擇商家標記可查看營業時間與出入安排。'),
    geometry: { hoarding: network.hoarding, detour: network.detour.geometry, pedestrian: network.pedestrian.geometry },
    roadNetwork: network, closedRoadName: closureName(network),
    geometryProvenance: {
      kind: 'osm-network-course-scenario', author: 'MutiaLine Hub coursework team (AI-assisted development)',
      method: 'Vehicle and walking routes use consecutive saved OSM way nodes. Hypothetical closure and road-width buffer are course design choices; original node and way IDs, steps, tags, snapshot and checksum are retained in roadNetwork.',
      anchor: { stationId: spec.stationId, coordinates: [...reference.coordinates], source: reference.source, accuracy: reference.accuracy, currentAlignmentVerified: false, role: 'query-area-background-only' },
      realWorksVerified: false, navigationSuitable: false, osmGeometryUsed: true,
      source: network.source, hoardingDesign: network.hoardingDesign,
      note: 'OSM geometry is not official construction geometry. Buffer width is illustrative, not measured. Shop access nodes do not identify actual doors. Missing road or access tags remain unknown.',
      notice: demoDataNotice
    },
    announcementIds: [], businessIds: [], sources: [], checkedOn: '2026-10-18'
  };
});

const businessSpecs = [
  ['DB01', 'S07', 'Canopy Coffee', 'food', 'operatingDuringWorks'],
  ['DB02', 'S07', 'Paper & Thread', 'retail', 'operatingDuringWorks'],
  ['DB03', 'S08', 'Courtyard Bites', 'food', 'operatingDuringWorks'],
  ['DB04', 'S08', 'Lantern Gifts', 'retail', 'temporarilyClosed'],
  ['DB05', 'S09', 'Neighbour Repair', 'service', 'operatingDuringWorks'],
  ['DB06', 'S19', 'Harbour Cup', 'food', 'operatingDuringWorks'],
  ['DB07', 'S20', 'Arcade Books', 'retail', 'operatingDuringWorks'],
  ['DB08', 'S20', 'City Print', 'service', 'temporarilyClosed']
];

export const demoBusinesses = businessSpecs.map(([id, stationId, name, category, operatingStatus]) => {
  const scenario = demoScenarios.find(item => item.stationId === stationId);
  const entranceReference = scenario.roadNetwork.entrances[id];
  if (!entranceReference) throw new Error(`Missing saved network access point: ${id}`);
  const entrance = [...entranceReference.coordinates];
  scenario.businessIds.push(id);
  const closed = operatingStatus === 'temporarilyClosed';
  return {
    ...demo, id, name, category, operatingStatus, scenarioId: scenario.id, stationId, stationIds: [stationId],
    locationText: scenario.locationText,
    locationDescription: l(`${stationId} area. The map marks the business access point on the walking route.`, `Kawasan ${stationId}. Peta menandakan titik akses perniagaan pada laluan berjalan.`, `${stationId} 周边；地图标出商家在步行路线上的接入点。`, `${stationId} 周邊；地圖標出商家在步行路線上的接入點。`),
    openingHours: closed
      ? l('Temporarily closed during the listed works period.', 'Ditutup sementara sepanjang tempoh kerja yang disenaraikan.', '所列施工时段内暂时停业。', '所列施工時段內暫時停業。')
      : l('Daily 09:00–18:00.', 'Setiap hari 09:00–18:00.', '每日 09:00–18:00。', '每日 09:00–18:00。'),
    accessNote: closed
      ? l('The business is temporarily closed. Its access marker remains visible for reference and does not indicate permission to enter.', 'Perniagaan ditutup sementara. Penanda akses kekal untuk rujukan dan tidak menunjukkan kebenaran masuk.', '商家暂时停业；接入点仍保留供查阅，不表示可以进入。', '商家暫時停業；接入點仍保留供查閱，不表示可以進入。')
      : l('The teal walking route connects to the marked business access point. Select the marker to view this connection on the map.', 'Laluan berjalan hijau kebiruan bersambung dengan titik akses perniagaan bertanda. Pilih penanda untuk melihat sambungan ini pada peta.', '青色步行路线连接标出的商家接入点，可在地图上选中标记查看。', '青色步行路線連接標出的商家接入點，可在地圖上選中標記查看。'),
    geometry: { type: 'Point', coordinates: entrance }, entrance: { type: 'Point', coordinates: [...entrance] },
    entranceReference: { ...entranceReference, source: scenario.roadNetwork.source },
    geometryProvenance: scenario.geometryProvenance, relationship: 'fictional-course-premise', sources: [], checkedOn: '2026-10-18'
  };
});

const noticeSpecs = [
  ['DA01', 'S07', 'roadClosure', l('Lintang Mayang Pasir 5 closure', 'Penutupan Lintang Mayang Pasir 5', 'Lintang Mayang Pasir 5 道路封闭', 'Lintang Mayang Pasir 5 道路封閉')],
  ['DA02', 'S08', 'roadClosure', l('Planned diversion at Persiaran Mahsuri', 'Lencongan dirancang di Persiaran Mahsuri', 'Persiaran Mahsuri 绕行计划', 'Persiaran Mahsuri 繞行計劃')],
  ['DA03', 'S09', 'progressUpdate', l('Relau walking connection update', 'Kemas kini sambungan berjalan Relau', 'Relau 步行连接进展', 'Relau 步行連接進展')],
  ['DA04', 'S19', 'progressUpdate', l('Lintang Macallum 1 access archive', 'Arkib akses Lintang Macallum 1', 'Lintang Macallum 1 过往通行安排', 'Lintang Macallum 1 過往通行安排')],
  ['DA05', 'S20', 'officialStatement', l('Cheong Fatt Tze access arrangements', 'Aturan akses Cheong Fatt Tze', 'Cheong Fatt Tze 通行安排说明', 'Cheong Fatt Tze 通行安排說明')],
  ['DA06', 'S07', 'officialStatement', l('Mayang Pasir shop access arrangements', 'Aturan akses kedai Mayang Pasir', 'Mayang Pasir 商家接入说明', 'Mayang Pasir 商家接入說明')]
];

export const demoAnnouncements = noticeSpecs.map(([id, stationId, category, title]) => {
  const scenario = demoScenarios.find(item => item.stationId === stationId);
  scenario.announcementIds.push(id);
  return {
    ...demo, id, scenarioId: scenario.id, stationId, stationIds: [stationId], category, title,
    summary: id==='DA06' ? l(
      'Customers and shop staff can reach the DB01 and DB02 access points on the S07 walking route.',
      'Pelanggan dan pekerja kedai boleh ke pintu masuk DB01 dan DB02 melalui laluan pejalan kaki S07.',
      '顾客及店员可沿 S07 步行路线前往 DB01 和 DB02 两处商家接入点。',
      '顧客及店員可沿 S07 步行路線前往 DB01 和 DB02 兩處商家接入點。'
    ) : category==='officialStatement' ? scenario.businessAccess : category==='roadClosure' ? scenario.vehicleAccess : scenario.pedestrianAccess,
    body: id==='DA06' ? l(
      'Check the directory for your shop’s entrance. On the S07 map, follow the teal route to DB01 or DB02. If driving, bypass the partial closure on Lintang Mayang Pasir 5 via the amber route. The directions below use the same S07 scenario as DA01.',
      'Semak pintu masuk kedai dalam direktori. Ikuti laluan hijau kebiruan pada peta S07 ke DB01 atau DB02. Jika memandu, ikuti lencongan jingga untuk mengelakkan bahagian Lintang Mayang Pasir 5 yang ditutup. Panduan di bawah berkongsi situasi S07 dengan DA01.',
      '先在目录确认商家入口，再沿 S07 地图的青绿色步行线前往 DB01 或 DB02。驾车请沿橙色绕行线避开 Lintang Mayang Pasir 5 局部封闭路段。下方通行说明与 DA01 共用 S07 施工情境。',
      '先在目錄確認商家入口，再沿 S07 地圖的青綠色步行線前往 DB01 或 DB02。駕車請沿橙色繞行線避開 Lintang Mayang Pasir 5 局部封閉路段。下方通行說明與 DA01 共用 S07 施工情境。'
    ) : scenario.description,
    publishAt: '2026-10-18', impactStartAt: scenario.impactStartAt, impactEndAt: scenario.impactEndAt,
    dailyWindow, sourceWindow: scenario.sourceWindow, locationText: scenario.locationText,
    roadAccess: scenario.vehicleAccess, pedestrianAccess: scenario.pedestrianAccess, businessAccess: scenario.businessAccess,
    currentStatus: scenario.status, planningOnly: false, geometry: scenario.geometry.hoarding,
    geometryProvenance: scenario.geometryProvenance, roadNetwork: scenario.roadNetwork, sources: [], checkedOn: '2026-10-18'
  };
});

export const demoGeoJSON = {
  type: 'FeatureCollection',
  features: demoScenarios.flatMap(scenario => Object.entries(scenario.geometry).map(([type, geometry]) => ({
    type: 'Feature', id: `${scenario.id}-${type}`, geometry,
    properties: { ...demo, scenarioId: scenario.id, stationId: scenario.stationId, type, status: scenario.status, geometryProvenance: 'osm-network-course-scenario', osmGeometryUsed: true, realWorksVerified: false, navigationSuitable: false }
  })))
};

export const demoBusinessGeoJSON = {
  type: 'FeatureCollection',
  features: demoBusinesses.map(business => ({ type: 'Feature', id: business.id, geometry: business.entrance,
    properties: { ...demo, type: 'entrance', businessId: business.id, scenarioId: business.scenarioId, stationId: business.stationId, name: business.name, operatingStatus: business.operatingStatus, osmNodeId: business.entranceReference.nodeId, osmWayId: business.entranceReference.wayId, geometryProvenance: 'osm-network-course-scenario', entranceKind: business.entranceReference.kind, realEntranceVerified: false } }))
};
