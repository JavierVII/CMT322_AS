// All locations, schedules, businesses and feedback below are fictional course samples.
// Stable identifiers and enum values are shared by every page; only display text is translated.
const l = (en, ms, hans, hant) => ({ en, ms, 'zh-Hans': hans, 'zh-Hant': hant });

export const zones = [
  {
    id: 'Z01',
    name: l('Esplanade Edge', 'Pinggir Esplanade', '滨海广场边区', '濱海廣場邊區'),
    status: 'inProgress',
    description: l(
      'Sample utility works occupy the eastern kerb. One vehicle lane is closed while a protected footway keeps the west-side shops accessible.',
      'Kerja utiliti contoh melibatkan bahu jalan timur. Satu lorong kenderaan ditutup, manakala laluan pejalan kaki terlindung mengekalkan akses ke kedai di sebelah barat.',
      '示例管线工程占用东侧路缘，一条车道暂时封闭；西侧保留有围护的步道，供顾客前往商店。',
      '示例管線工程佔用東側路緣，一條車道暫時封閉；西側保留有圍護的步道，供顧客前往商店。'),
    impactStartAt: '2026-10-10T08:00:00+08:00',
    impactEndAt: '2026-11-20T18:00:00+08:00',
    expectedCompletionAt: '2026-11-20T18:00:00+08:00',
    vehicleAccess: l(
      'Use the signed western loop via Community Road. Keep the loading bay clear; the eastern approach is closed in this sample.',
      'Gunakan lencongan barat bertanda melalui Community Road. Pastikan ruang memunggah tidak terhalang; laluan masuk timur ditutup dalam contoh ini.',
      '车辆按标志经 Community Road 西侧环线绕行，请勿占用装卸区；本示例的东侧入口封闭。',
      '車輛按標誌經 Community Road 西側環線繞行，請勿佔用裝卸區；本示例的東側入口封閉。'),
    pedestrianAccess: l(
      'Follow the dashed green footway from Community Road to the west entrance of Kopi Corner (B01). Continue north to the bookshop; do not cross the hoarding.',
      'Ikut laluan hijau putus-putus dari Community Road ke pintu masuk barat Kopi Corner (B01). Teruskan ke utara untuk ke kedai buku; jangan melintasi penghadang.',
      '沿绿色虚线步道从 Community Road 前往 Kopi Corner（B01）西侧入口，再向北可到书店；请勿穿越围挡。',
      '沿綠色虛線步道從 Community Road 前往 Kopi Corner（B01）西側入口，再向北可到書店；請勿穿越圍擋。'),
    svg: { x: 145, y: 120, hoarding: '110,75 190,75 205,160 120,170', detour: 'M 230 65 L 245 210 L 45 230 L 35 95', pedestrian: 'M 75 265 L 75 210 L 75 100 L 105 100' },
    sourceType: 'sample'
  },
  {
    id: 'Z02',
    name: l('Market Street', 'Market Street', 'Market Street 市集区', 'Market Street 市集區'),
    status: 'inProgress',
    description: l(
      'Sample drainage works narrow Market Street beside the market. The centre of the road is fenced off and short delivery stops move to the south loading bay.',
      'Kerja saliran contoh menyempitkan Market Street di tepi pasar. Bahagian tengah jalan dipagar dan hentian penghantaran singkat dipindahkan ke ruang memunggah selatan.',
      '示例排水工程使市集旁的 Market Street 变窄，道路中央设围挡，短时送货改用南侧装卸区。',
      '示例排水工程使市集旁的 Market Street 變窄，道路中央設圍擋，短時送貨改用南側裝卸區。'),
    impactStartAt: '2026-10-12T09:00:00+08:00',
    impactEndAt: '2026-10-30T17:00:00+08:00',
    expectedCompletionAt: '2026-10-30T17:00:00+08:00',
    vehicleAccess: l(
      'Approach from the south via Market Lane and leave by Community Road. Delivery vehicles use the marked south loading bay between 09:00 and 11:00.',
      'Masuk dari selatan melalui Market Lane dan keluar melalui Community Road. Kenderaan penghantaran menggunakan ruang memunggah selatan bertanda antara 09:00 hingga 11:00.',
      '车辆由南侧 Market Lane 驶入，经 Community Road 驶出；送货车辆在 09:00–11:00 使用有标志的南侧装卸区。',
      '車輛由南側 Market Lane 駛入，經 Community Road 駛出；送貨車輛在 09:00–11:00 使用有標誌的南側裝卸區。'),
    pedestrianAccess: l(
      'Use the covered north arcade to reach Pasar Pantry and the east door of Daily Goods. The temporary ramp is beside the market noticeboard.',
      'Gunakan arked berbumbung utara untuk ke Pasar Pantry dan pintu timur Daily Goods. Tanjakan sementara berada di sebelah papan notis pasar.',
      '沿北侧有盖走廊前往 Pasar Pantry 及 Daily Goods 东侧入口；临时坡道位于市集告示板旁。',
      '沿北側有蓋走廊前往 Pasar Pantry 及 Daily Goods 東側入口；臨時坡道位於市集告示板旁。'),
    svg: { x: 330, y: 195, hoarding: '290,150 365,145 380,235 300,245', detour: 'M 260 300 L 415 300 L 420 110 L 275 110', pedestrian: 'M 255 145 L 270 115 L 390 110 L 405 160' },
    sourceType: 'sample'
  },
  {
    id: 'Z03',
    name: l('Kampung Baru Link', 'Sambungan Kampung Baru', 'Kampung Baru 连接区', 'Kampung Baru 連接區'),
    status: 'planned',
    description: l(
      'A sample work area is scheduled for the Kampung Baru Link. The present crossing remains available until the displayed start time; a protected replacement crossing is planned.',
      'Kawasan kerja contoh dijadualkan di Sambungan Kampung Baru. Lintasan sedia ada kekal boleh digunakan sehingga waktu mula yang dipaparkan; lintasan gantian terlindung dirancang.',
      'Kampung Baru 连接区计划开展示例工程；现有过街点在所示开工时间前仍可使用，随后启用有围护的临时过街点。',
      'Kampung Baru 連接區計劃開展示例工程；現有過街點在所示開工時間前仍可使用，隨後啟用有圍護的臨時過街點。'),
    impactStartAt: '2026-10-20T08:00:00+08:00',
    impactEndAt: '2026-11-15T18:00:00+08:00',
    expectedCompletionAt: '2026-11-15T18:00:00+08:00',
    vehicleAccess: l(
      'Before 20 October, use the existing link. During the sample works, follow the southern loop along Community Road and avoid the signed work entrance.',
      'Sebelum 20 Oktober, gunakan sambungan sedia ada. Semasa kerja contoh, ikut lencongan selatan sepanjang Community Road dan elakkan pintu masuk kerja bertanda.',
      '10 月 20 日前可使用现有连接道路；示例施工期间沿 Community Road 南侧环线绕行，避开有标志的施工入口。',
      '10 月 20 日前可使用現有連接道路；示例施工期間沿 Community Road 南側環線繞行，避開有標誌的施工入口。'),
    pedestrianAccess: l(
      'The planned temporary path runs along the west fence to Kampung Repair Studio. Use the existing crossing until the temporary crossing opens on 20 October.',
      'Laluan sementara yang dirancang mengikuti pagar barat ke Kampung Repair Studio. Gunakan lintasan sedia ada sehingga lintasan sementara dibuka pada 20 Oktober.',
      '计划中的临时步道沿西侧围栏通往 Kampung Repair Studio；10 月 20 日临时过街点启用前，请使用现有过街点。',
      '計劃中的臨時步道沿西側圍欄通往 Kampung Repair Studio；10 月 20 日臨時過街點啟用前，請使用現有過街點。'),
    svg: { x: 500, y: 320, hoarding: '460,280 545,280 550,365 465,370', detour: 'M 420 275 L 415 420 L 590 420 L 595 275', pedestrian: 'M 440 240 L 435 385 L 470 390' },
    sourceType: 'sample'
  },
  {
    id: 'Z04',
    name: l('Waterfront Walk', 'Laluan Tepi Air', '滨水步行区', '濱水步行區'),
    status: 'completed',
    description: l(
      'The sample resurfacing stage finished on 10 October. The waterfront footway has reopened; the outline and paths show the previous work arrangement for reference.',
      'Peringkat penurapan semula contoh selesai pada 10 Oktober. Laluan tepi air telah dibuka semula; garisan kawasan dan laluan menunjukkan susunan kerja terdahulu sebagai rujukan.',
      '示例路面修复阶段已于 10 月 10 日完成，滨水步道重新开放；图中的围挡轮廓及路线仅展示先前施工安排，供参考。',
      '示例路面修復階段已於 10 月 10 日完成，濱水步道重新開放；圖中的圍擋輪廓及路線僅展示先前施工安排，供參考。'),
    impactStartAt: '2026-09-20T08:00:00+08:00',
    impactEndAt: '2026-10-10T18:00:00+08:00',
    expectedCompletionAt: '2026-10-10T18:00:00+08:00',
    vehicleAccess: l(
      'The ordinary east approach is available again in this completed sample. The former northern detour is shown only as a reference route.',
      'Laluan masuk timur biasa boleh digunakan semula dalam contoh yang telah selesai ini. Lencongan utara terdahulu dipaparkan sebagai rujukan sahaja.',
      '本已完成示例中的常规东侧入口恢复使用；原北侧绕行线仅作参考。',
      '本已完成示例中的常規東側入口恢復使用；原北側繞行線僅作參考。'),
    pedestrianAccess: l(
      'Use the reopened waterfront footway to Bay Snacks and Seaside Cycle Care. Both entrances face the promenade; no crossing of the former work area is required.',
      'Gunakan laluan tepi air yang dibuka semula untuk ke Bay Snacks dan Seaside Cycle Care. Kedua-dua pintu masuk menghadap persiaran; tidak perlu melintasi bekas kawasan kerja.',
      '沿重新开放的滨水步道可到 Bay Snacks 和 Seaside Cycle Care；两家入口均朝向海滨步道，无须穿越原施工区。',
      '沿重新開放的濱水步道可到 Bay Snacks 和 Seaside Cycle Care；兩家入口均朝向海濱步道，無須穿越原施工區。'),
    svg: { x: 675, y: 175, hoarding: '635,125 720,130 725,215 640,225', detour: 'M 600 110 L 600 75 L 770 75 L 775 245', pedestrian: 'M 610 250 L 755 250 L 765 175 L 780 175' },
    sourceType: 'sample'
  },
  {
    id: 'Z05',
    name: l('Community Crossing', 'Lintasan Komuniti', '社区过街区', '社區過街區'),
    status: 'inProgress',
    description: l(
      'Sample crossing improvements occupy the centre island. A temporary signal-controlled crossing on the south side keeps the community facilities accessible.',
      'Kerja penambahbaikan lintasan contoh melibatkan pulau tengah. Lintasan sementara berlampu isyarat di sebelah selatan mengekalkan akses ke kemudahan komuniti.',
      '示例过街设施改善工程占用中央安全岛，南侧保留设置信号灯的临时过街点，供行人前往社区设施。',
      '示例過街設施改善工程佔用中央安全島，南側保留設置信號燈的臨時過街點，供行人前往社區設施。'),
    impactStartAt: '2026-10-08T08:00:00+08:00',
    impactEndAt: '2026-10-28T18:00:00+08:00',
    expectedCompletionAt: '2026-10-28T18:00:00+08:00',
    vehicleAccess: l(
      'Use the western bypass and follow the temporary signals. The central turning pocket is closed; use the next signed turn instead.',
      'Gunakan pintasan barat dan patuhi lampu isyarat sementara. Ruang membelok tengah ditutup; gunakan simpang bertanda seterusnya.',
      '车辆走西侧便道并遵守临时信号灯；中央转弯车道封闭，请使用下一个有标志的转弯点。',
      '車輛走西側便道並遵守臨時信號燈；中央轉彎車道封閉，請使用下一個有標誌的轉彎點。'),
    pedestrianAccess: l(
      'Cross at the temporary signals south of the work area, then follow the eastern footway to Community Copy House. The ramp remains clear in this sample arrangement.',
      'Melintas di lampu isyarat sementara di selatan kawasan kerja, kemudian ikut laluan timur ke Community Copy House. Tanjakan kekal tidak terhalang dalam susunan contoh ini.',
      '在施工区南侧的临时信号灯处过街，再沿东侧步道前往 Community Copy House；本示例安排保留畅通的坡道。',
      '在施工區南側的臨時信號燈處過街，再沿東側步道前往 Community Copy House；本示例安排保留暢通的坡道。'),
    svg: { x: 745, y: 405, hoarding: '700,360 780,355 790,435 710,445', detour: 'M 665 325 L 645 480 L 825 480 L 835 330', pedestrian: 'M 675 455 L 810 455 L 815 405 L 845 405' },
    sourceType: 'sample'
  }
];

export const announcements = [
  {
    id: 'ANN01', category: 'roadClosure', publishAt: '2026-10-15T09:30:00+08:00',
    impactStartAt: '2026-10-15T10:00:00+08:00', impactEndAt: '2026-10-30T17:00:00+08:00', zoneIds: ['Z02'], sourceType: 'sample',
    title: l('Market Street: use the south approach', 'Market Street: guna laluan masuk selatan', 'Market Street：请由南侧驶入', 'Market Street：請由南側駛入'),
    summary: l('A sample lane closure changes market deliveries; the north arcade stays open for pedestrians.', 'Penutupan lorong contoh mengubah penghantaran pasar; arked utara kekal dibuka kepada pejalan kaki.', '示例车道封闭调整市集送货路线，北侧走廊继续供行人使用。', '示例車道封閉調整市集送貨路線，北側走廊繼續供行人使用。'),
    body: l(
      'This course sample shows a temporary lane closure beside Market Street drainage works. From the displayed start time, vehicles enter from Market Lane to the south and leave by Community Road. A marked loading bay supports short deliveries from 09:00 to 11:00. The arrangement lasts until the displayed end time and is not an official traffic notice.',
      'Contoh kursus ini menunjukkan penutupan lorong sementara di tepi kerja saliran Market Street. Mulai waktu mula yang dipaparkan, kenderaan masuk dari Market Lane di selatan dan keluar melalui Community Road. Ruang memunggah bertanda menyediakan penghantaran singkat dari 09:00 hingga 11:00. Susunan ini berkuat kuasa sehingga waktu tamat yang dipaparkan dan bukan notis trafik rasmi.',
      '本课程示例展示 Market Street 排水工程旁的临时车道封闭。自所示开始时间起，车辆由南侧 Market Lane 驶入，经 Community Road 驶出；有标志的装卸区于 09:00–11:00 供短时送货。安排持续至所示结束时间，不属于官方交通通告。',
      '本課程示例展示 Market Street 排水工程旁的臨時車道封閉。自所示開始時間起，車輛由南側 Market Lane 駛入，經 Community Road 駛出；有標誌的裝卸區於 09:00–11:00 供短時送貨。安排持續至所示結束時間，不屬於官方交通通告。'),
    roadAccess: l('Enter via Market Lane; exit via Community Road. Do not stop beside the hoarding.', 'Masuk melalui Market Lane; keluar melalui Community Road. Jangan berhenti di sebelah penghadang.', '从 Market Lane 驶入，经 Community Road 驶出；请勿在围挡旁停车。', '從 Market Lane 駛入，經 Community Road 駛出；請勿在圍擋旁停車。'),
    pedestrianAccess: l('Follow the covered north arcade and use the ramp beside the noticeboard.', 'Ikut arked berbumbung utara dan gunakan tanjakan di sebelah papan notis.', '沿北侧有盖走廊通行，使用告示板旁的坡道。', '沿北側有蓋走廊通行，使用告示板旁的坡道。'),
    businessAccess: l('Pasar Pantry uses its north door; Daily Goods uses its east door.', 'Pasar Pantry menggunakan pintu utara; Daily Goods menggunakan pintu timur.', 'Pasar Pantry 使用北门；Daily Goods 使用东门。', 'Pasar Pantry 使用北門；Daily Goods 使用東門。')
  },
  {
    id: 'ANN02', category: 'progressUpdate', publishAt: '2026-10-14T16:00:00+08:00',
    impactStartAt: '2026-09-20T08:00:00+08:00', impactEndAt: '2026-10-10T18:00:00+08:00', zoneIds: ['Z04'], sourceType: 'sample',
    title: l('Waterfront footway reopened in sample stage', 'Laluan tepi air dibuka semula dalam peringkat contoh', '示例阶段完成：滨水步道重新开放', '示例階段完成：濱水步道重新開放'),
    summary: l('The completed sample resurfacing stage restores access to the promenade entrances.', 'Peringkat penurapan semula contoh yang selesai memulihkan akses ke pintu masuk persiaran.', '示例路面修复阶段已完成，海滨步道一侧的入口恢复使用。', '示例路面修復階段已完成，海濱步道一側的入口恢復使用。'),
    body: l(
      'The sample Waterfront Walk resurfacing stage finished on 10 October at 18:00. The footway and ordinary east vehicle approach are shown as reopened. The map keeps the previous work outline as a reference, clearly marked completed. This is a fictional progress example for the course, not a verified construction update.',
      'Peringkat penurapan semula contoh di Laluan Tepi Air selesai pada 10 Oktober, 18:00. Laluan pejalan kaki dan laluan masuk kenderaan timur biasa dipaparkan sebagai dibuka semula. Peta mengekalkan garisan kawasan kerja terdahulu sebagai rujukan, dengan tanda siap yang jelas. Ini contoh kemajuan rekaan untuk kursus, bukan kemas kini pembinaan yang disahkan.',
      '滨水步行区的示例路面修复阶段于 10 月 10 日 18:00 完成。步道及常规东侧车辆入口已在示例中恢复使用。地图保留先前施工范围供参考，并明确标注为已完成。这是课程虚构进度示例，并非经核实的施工更新。',
      '濱水步行區的示例路面修復階段於 10 月 10 日 18:00 完成。步道及常規東側車輛入口已在示例中恢復使用。地圖保留先前施工範圍供參考，並明確標註為已完成。這是課程虛構進度示例，並非經核實的施工更新。'),
    roadAccess: l('The east approach is available; the former northern detour is for reference.', 'Laluan masuk timur boleh digunakan; lencongan utara terdahulu untuk rujukan.', '东侧入口可使用；原北侧绕行线仅供参考。', '東側入口可使用；原北側繞行線僅供參考。'),
    pedestrianAccess: l('The promenade footway is open in this completed sample.', 'Laluan persiaran dibuka dalam contoh yang telah selesai ini.', '本已完成示例中的海滨步道已开放。', '本已完成示例中的海濱步道已開放。'),
    businessAccess: l('Bay Snacks and Seaside Cycle Care use their promenade-facing doors.', 'Bay Snacks dan Seaside Cycle Care menggunakan pintu yang menghadap persiaran.', 'Bay Snacks 与 Seaside Cycle Care 使用朝向海滨步道的入口。', 'Bay Snacks 與 Seaside Cycle Care 使用朝向海濱步道的入口。')
  },
  {
    id: 'ANN03', category: 'officialStatement', publishAt: '2026-10-13T11:00:00+08:00',
    impactStartAt: '2026-10-13T11:00:00+08:00', impactEndAt: '2026-11-20T18:00:00+08:00', zoneIds: ['Z01', 'Z02', 'Z03', 'Z04', 'Z05'], sourceType: 'sample',
    title: l('Demo project statement: access information explained', 'Kenyataan projek demo: penerangan maklumat akses', '演示项目说明：如何阅读出入信息', '演示項目說明：如何閱讀出入資訊'),
    summary: l('A sample project-team statement explains dates, map layers and business entrance notes.', 'Kenyataan pasukan projek contoh menerangkan tarikh, lapisan peta dan nota pintu masuk perniagaan.', '示例项目团队说明日期、地图图层及商家入口提示的含义。', '示例項目團隊說明日期、地圖圖層及商家入口提示的含義。'),
    body: l(
      'This fictional project-team statement demonstrates the official-statement category. Check the impact dates in each notice, then select the matching zone on the schematic map. Map geometry is illustrative and is not turn-by-turn navigation. Business operating status describes the sample construction period, not whether a door is open at the current hour. Feedback stays in this browser and is not sent to an authority.',
      'Kenyataan pasukan projek rekaan ini menunjukkan kategori kenyataan rasmi. Semak tarikh kesan dalam setiap notis, kemudian pilih zon yang sepadan pada peta skematik. Bentuk peta ialah ilustrasi dan bukan navigasi terperinci. Status operasi perniagaan menerangkan tempoh pembinaan contoh, bukan sama ada premis dibuka pada waktu semasa. Maklum balas kekal dalam pelayar ini dan tidak dihantar kepada pihak berkuasa.',
      '本虚构项目团队说明用于演示“官方声明”类别。请先查看各公告的影响时段，再到示意图选择对应区域。图形仅作说明，不提供逐路口导航。商家经营状态表示其在示例施工期间的安排，不代表当前时刻是否开门。反馈仅保存在当前浏览器，不会发送给真实机构。',
      '本虛構項目團隊說明用於演示「官方聲明」類別。請先查看各公告的影響時段，再到示意圖選擇對應區域。圖形僅作說明，不提供逐路口導航。商家經營狀態表示其在示例施工期間的安排，不代表當前時刻是否開門。回饋僅儲存在目前瀏覽器，不會傳送給真實機構。'),
    roadAccess: l('Read the selected zone for the relevant sample vehicle arrangement.', 'Baca zon yang dipilih untuk susunan kenderaan contoh yang berkaitan.', '请在所选区域查看对应的示例车辆通行安排。', '請在所選區域查看對應的示例車輛通行安排。'),
    pedestrianAccess: l('Use the pedestrian layer and the matching written instructions together.', 'Gunakan lapisan pejalan kaki bersama arahan bertulis yang sepadan.', '请结合行人图层与对应文字说明查看。', '請結合行人圖層與對應文字說明查看。'),
    businessAccess: l('The directory links every sample business to its construction zone.', 'Direktori memautkan setiap perniagaan contoh kepada zon pembinaannya.', '目录中的每家示例商家都链接至关联施工区。', '目錄中的每家示例商家都連結至關聯施工區。')
  },
  {
    id: 'ANN04', category: 'roadClosure', publishAt: '2026-10-12T08:00:00+08:00',
    impactStartAt: '2026-10-12T08:00:00+08:00', impactEndAt: '2026-11-20T18:00:00+08:00', zoneIds: ['Z01'], sourceType: 'sample',
    title: l('Esplanade Edge: eastern lane closed', 'Pinggir Esplanade: lorong timur ditutup', '滨海广场边区：东侧车道封闭', '濱海廣場邊區：東側車道封閉'),
    summary: l('Use the western vehicle loop; a protected footway connects to Kopi Corner.', 'Gunakan lencongan kenderaan barat; laluan terlindung menghubungkan Kopi Corner.', '车辆使用西侧环线；有围护的步道可通往 Kopi Corner。', '車輛使用西側環線；有圍護的步道可通往 Kopi Corner。'),
    body: l(
      'This sample notice describes an eastern lane closure for utility works at Esplanade Edge. The western loop via Community Road remains the vehicle approach. A separate protected footway runs outside the hoarding and reaches the west entrance of Kopi Corner. Please keep the sample loading bay and pedestrian ramp clear. These dates and routes are fictional course content.',
      'Notis contoh ini menerangkan penutupan lorong timur untuk kerja utiliti di Pinggir Esplanade. Lencongan barat melalui Community Road kekal sebagai laluan masuk kenderaan. Laluan pejalan kaki terlindung yang berasingan berada di luar penghadang dan menuju ke pintu masuk barat Kopi Corner. Pastikan ruang memunggah contoh dan tanjakan pejalan kaki tidak terhalang. Tarikh dan laluan ini ialah kandungan kursus rekaan.',
      '本示例公告说明滨海广场边区管线工程期间的东侧车道封闭。车辆继续经 Community Road 西侧环线驶入。独立的有围护步道沿围挡外侧延伸，可到 Kopi Corner 西侧入口。请保持示例装卸区与行人坡道畅通。以上日期与路线均为课程虚构内容。',
      '本示例公告說明濱海廣場邊區管線工程期間的東側車道封閉。車輛繼續經 Community Road 西側環線駛入。獨立的有圍護步道沿圍擋外側延伸，可到 Kopi Corner 西側入口。請保持示例裝卸區與行人坡道暢通。以上日期與路線均為課程虛構內容。'),
    roadAccess: l('Follow the western loop via Community Road; the east approach is closed.', 'Ikut lencongan barat melalui Community Road; laluan masuk timur ditutup.', '经 Community Road 西侧环线绕行；东侧入口封闭。', '經 Community Road 西側環線繞行；東側入口封閉。'),
    pedestrianAccess: l('Follow the dashed green path outside the hoarding to the shop entrances.', 'Ikut laluan hijau putus-putus di luar penghadang ke pintu masuk kedai.', '沿围挡外侧绿色虚线步道前往商家入口。', '沿圍擋外側綠色虛線步道前往商家入口。'),
    businessAccess: l('Kopi Corner uses its west door; Paper & Pages uses its north arcade door.', 'Kopi Corner menggunakan pintu barat; Paper & Pages menggunakan pintu arked utara.', 'Kopi Corner 使用西门；Paper & Pages 使用北侧走廊入口。', 'Kopi Corner 使用西門；Paper & Pages 使用北側走廊入口。')
  },
  {
    id: 'ANN05', category: 'progressUpdate', publishAt: '2026-10-11T15:00:00+08:00',
    impactStartAt: '2026-10-08T08:00:00+08:00', impactEndAt: '2026-10-28T18:00:00+08:00', zoneIds: ['Z05'], sourceType: 'sample',
    title: l('Community Crossing: temporary ramp ready', 'Lintasan Komuniti: tanjakan sementara siap', '社区过街区：临时坡道已就绪', '社區過街區：臨時坡道已就緒'),
    summary: l('A sample progress update shows the southern crossing and eastern footway in use.', 'Kemas kini kemajuan contoh menunjukkan lintasan selatan dan laluan timur sedang digunakan.', '示例进度更新展示已启用的南侧过街点与东侧步道。', '示例進度更新展示已啟用的南側過街點與東側步道。'),
    body: l(
      'In this fictional stage update, a temporary ramp is ready at the southern signal-controlled crossing. The centre island remains within the work area until 28 October. Pedestrians can follow the eastern footway to Community Copy House. The example demonstrates how a progress notice explains continuing access while work is in progress.',
      'Dalam kemas kini peringkat rekaan ini, tanjakan sementara telah siap di lintasan selatan berlampu isyarat. Pulau tengah kekal dalam kawasan kerja sehingga 28 Oktober. Pejalan kaki boleh mengikuti laluan timur ke Community Copy House. Contoh ini menunjukkan cara notis kemajuan menerangkan akses yang diteruskan semasa kerja berlangsung.',
      '本虚构阶段更新中，南侧信号灯过街点的临时坡道已准备就绪。中央安全岛在 10 月 28 日前仍属于施工区。行人可沿东侧步道前往 Community Copy House。本示例展示进度公告如何在施工持续期间说明可用通行方式。',
      '本虛構階段更新中，南側信號燈過街點的臨時坡道已準備就緒。中央安全島在 10 月 28 日前仍屬於施工區。行人可沿東側步道前往 Community Copy House。本示例展示進度公告如何在施工持續期間說明可用通行方式。'),
    roadAccess: l('Use the western bypass and obey the temporary traffic signals.', 'Gunakan pintasan barat dan patuhi lampu isyarat sementara.', '使用西侧便道并遵守临时交通信号。', '使用西側便道並遵守臨時交通信號。'),
    pedestrianAccess: l('Use the south crossing, its ramp, and then the eastern footway.', 'Gunakan lintasan selatan, tanjakannya, kemudian laluan timur.', '使用南侧过街点及其坡道，再沿东侧步道通行。', '使用南側過街點及其坡道，再沿東側步道通行。'),
    businessAccess: l('Community Copy House remains accessible from its east-side entrance.', 'Community Copy House kekal boleh diakses melalui pintu masuk timurnya.', 'Community Copy House 继续使用东侧入口。', 'Community Copy House 繼續使用東側入口。')
  },
  {
    id: 'ANN06', category: 'officialStatement', publishAt: '2026-10-10T10:00:00+08:00',
    impactStartAt: '2026-10-20T08:00:00+08:00', impactEndAt: '2026-11-15T18:00:00+08:00', zoneIds: ['Z03'], sourceType: 'sample',
    title: l('Demo project statement: planned Kampung Baru stage', 'Kenyataan projek demo: peringkat Kampung Baru yang dirancang', '演示项目说明：Kampung Baru 计划阶段', '演示項目說明：Kampung Baru 計劃階段'),
    summary: l('The sample schedule begins on 20 October; existing access stays available beforehand.', 'Jadual contoh bermula pada 20 Oktober; akses sedia ada kekal tersedia sebelum itu.', '示例计划于 10 月 20 日开始，此前保持现有通行安排。', '示例計劃於 10 月 20 日開始，此前保持現有通行安排。'),
    body: l(
      'This fictional project-team statement introduces the planned Kampung Baru Link stage. The impact window is 20 October to 15 November. Existing access remains available before the start. During the sample work period, vehicles use the southern loop and pedestrians use the protected western path. Kampung Repair Studio is shown as temporarily closed throughout that stage. This is not a real project announcement.',
      'Kenyataan pasukan projek rekaan ini memperkenalkan peringkat Sambungan Kampung Baru yang dirancang. Tempoh kesan ialah 20 Oktober hingga 15 November. Akses sedia ada kekal tersedia sebelum kerja bermula. Semasa tempoh kerja contoh, kenderaan menggunakan lencongan selatan dan pejalan kaki menggunakan laluan barat terlindung. Kampung Repair Studio dipaparkan sebagai ditutup sementara sepanjang peringkat itu. Ini bukan pengumuman projek sebenar.',
      '本虚构项目团队说明介绍 Kampung Baru 连接区的计划阶段，影响时段为 10 月 20 日至 11 月 15 日。开工前保持现有通行方式；示例施工期间，车辆使用南侧环线，行人使用西侧有围护步道。Kampung Repair Studio 在该阶段显示为暂时停业。本内容不是真实项目公告。',
      '本虛構項目團隊說明介紹 Kampung Baru 連接區的計劃階段，影響時段為 10 月 20 日至 11 月 15 日。開工前保持現有通行方式；示例施工期間，車輛使用南側環線，行人使用西側有圍護步道。Kampung Repair Studio 在該階段顯示為暫時停業。本內容不是真實項目公告。'),
    roadAccess: l('Before the start, use the existing link; during works, follow the southern loop.', 'Sebelum mula, gunakan sambungan sedia ada; semasa kerja, ikut lencongan selatan.', '开工前使用现有连接道路；施工期间走南侧环线。', '開工前使用現有連接道路；施工期間走南側環線。'),
    pedestrianAccess: l('The western protected path is planned to open when this stage starts.', 'Laluan barat terlindung dirancang dibuka apabila peringkat ini bermula.', '西侧有围护步道计划于本阶段开始时启用。', '西側有圍護步道計劃於本階段開始時啟用。'),
    businessAccess: l('Kampung Repair Studio is temporarily closed for this sample stage; the other directory businesses have separate arrangements.', 'Kampung Repair Studio ditutup sementara bagi peringkat contoh ini; perniagaan direktori lain mempunyai susunan berasingan.', 'Kampung Repair Studio 在本示例阶段暂时停业；目录中其他商家有各自安排。', 'Kampung Repair Studio 在本示例階段暫時停業；目錄中其他商家有各自安排。')
  }
];

export const businesses = [
  {
    id: 'B01', name: 'Kopi Corner', category: 'food', operatingStatus: 'operatingDuringWorks', zoneId: 'Z01',
    openingHours: l('Daily, 07:30–17:00', 'Setiap hari, 07:30–17:00', '每天 07:30–17:00', '每天 07:30–17:00'),
    locationDescription: l('West-side row at Esplanade Edge, beside the protected footway.', 'Deretan barat di Pinggir Esplanade, di sebelah laluan terlindung.', '滨海广场边区西侧商铺，紧邻有围护的步道。', '濱海廣場邊區西側商舖，緊鄰有圍護的步道。'),
    accessNote: l('Use the west entrance from Community Road. The green dashed path on the Z01 map leads directly to this entrance; keep clear of the eastern hoarding.', 'Gunakan pintu masuk barat dari Community Road. Laluan hijau putus-putus pada peta Z01 menuju terus ke pintu ini; jauhi penghadang timur.', '从 Community Road 使用西侧入口。Z01 地图上的绿色虚线步道直达该入口；请远离东侧围挡。', '從 Community Road 使用西側入口。Z01 地圖上的綠色虛線步道直達該入口；請遠離東側圍擋。'),
    entrance: { x: 75, y: 210 }, sourceType: 'sample'
  },
  {
    id: 'B02', name: 'Paper & Pages', category: 'retail', operatingStatus: 'operatingDuringWorks', zoneId: 'Z01',
    openingHours: l('Monday–Saturday, 10:00–18:00; Sunday closed', 'Isnin–Sabtu, 10:00–18:00; Ahad tutup', '周一至周六 10:00–18:00；周日休息', '週一至週六 10:00–18:00；週日休息'),
    locationDescription: l('North end of the Esplanade Edge west-side arcade.', 'Hujung utara arked barat Pinggir Esplanade.', '滨海广场边区西侧走廊北端。', '濱海廣場邊區西側走廊北端。'),
    accessNote: l('Follow the protected footway north from Kopi Corner and enter through the north arcade door. The eastern frontage is within the sample work boundary.', 'Ikut laluan terlindung ke utara dari Kopi Corner dan masuk melalui pintu arked utara. Bahagian hadapan timur berada dalam sempadan kerja contoh.', '从 Kopi Corner 沿有围护步道向北，使用北侧走廊入口；东侧临街区域在示例施工范围内。', '從 Kopi Corner 沿有圍護步道向北，使用北側走廊入口；東側臨街區域在示例施工範圍內。'),
    entrance: { x: 105, y: 100 }, sourceType: 'sample'
  },
  {
    id: 'B03', name: 'Pasar Pantry', category: 'food', operatingStatus: 'operatingDuringWorks', zoneId: 'Z02',
    openingHours: l('Tuesday–Sunday, 08:00–16:00; Monday closed', 'Selasa–Ahad, 08:00–16:00; Isnin tutup', '周二至周日 08:00–16:00；周一休息', '週二至週日 08:00–16:00；週一休息'),
    locationDescription: l('North arcade of Market Street, near the market noticeboard.', 'Arked utara Market Street, berhampiran papan notis pasar.', 'Market Street 北侧走廊，靠近市集告示板。', 'Market Street 北側走廊，靠近市集告示板。'),
    accessNote: l('Use the north arcade door and the temporary ramp beside the noticeboard. Deliveries use the separate south loading bay; the centre lane is closed.', 'Gunakan pintu arked utara dan tanjakan sementara di sebelah papan notis. Penghantaran menggunakan ruang memunggah selatan yang berasingan; lorong tengah ditutup.', '使用北侧走廊入口与告示板旁的临时坡道；送货另用南侧装卸区，中央车道封闭。', '使用北側走廊入口與告示板旁的臨時坡道；送貨另用南側裝卸區，中央車道封閉。'),
    entrance: { x: 270, y: 115 }, sourceType: 'sample'
  },
  {
    id: 'B04', name: 'Daily Goods', category: 'retail', operatingStatus: 'operatingDuringWorks', zoneId: 'Z02',
    openingHours: l('Daily, 09:00–20:00', 'Setiap hari, 09:00–20:00', '每天 09:00–20:00', '每天 09:00–20:00'),
    locationDescription: l('East corner of the Market Street shopping row.', 'Sudut timur deretan kedai Market Street.', 'Market Street 商铺东侧转角。', 'Market Street 商舖東側轉角。'),
    accessNote: l('Use the east door reached from the north arcade. The usual street-front door is closed during the sample drainage stage.', 'Gunakan pintu timur yang boleh diakses dari arked utara. Pintu hadapan jalan biasa ditutup semasa peringkat saliran contoh.', '从北侧走廊前往东侧入口；示例排水工程期间，常规临街入口关闭。', '從北側走廊前往東側入口；示例排水工程期間，常規臨街入口關閉。'),
    entrance: { x: 405, y: 160 }, sourceType: 'sample'
  },
  {
    id: 'B05', name: 'Kampung Repair Studio', category: 'service', operatingStatus: 'temporarilyClosed', zoneId: 'Z03',
    openingHours: l('Temporarily closed for the sample stage, 20 October–15 November', 'Ditutup sementara bagi peringkat contoh, 20 Oktober–15 November', '示例阶段暂时停业：10 月 20 日至 11 月 15 日', '示例階段暫時停業：10 月 20 日至 11 月 15 日'),
    locationDescription: l('West fence line at Kampung Baru Link.', 'Sepanjang pagar barat di Sambungan Kampung Baru.', 'Kampung Baru 连接区西侧围栏旁。', 'Kampung Baru 連接區西側圍欄旁。'),
    accessNote: l('The studio is shown as temporarily closed during the planned sample stage. The western temporary path reaches the gate for access information, but no customer service is available during that period.', 'Studio dipaparkan sebagai ditutup sementara semasa peringkat contoh yang dirancang. Laluan sementara barat menuju ke pagar untuk maklumat akses, tetapi tiada perkhidmatan pelanggan tersedia sepanjang tempoh itu.', '工作室在计划中的示例阶段暂时停业；西侧临时步道可到达大门查看出入说明，但该时段不提供顾客服务。', '工作室在計劃中的示例階段暫時停業；西側臨時步道可到達大門查看出入說明，但該時段不提供顧客服務。'),
    entrance: { x: 470, y: 390 }, sourceType: 'sample'
  },
  {
    id: 'B06', name: 'Bay Snacks', category: 'food', operatingStatus: 'operatingDuringWorks', zoneId: 'Z04',
    openingHours: l('Daily, 11:00–21:00', 'Setiap hari, 11:00–21:00', '每天 11:00–21:00', '每天 11:00–21:00'),
    locationDescription: l('South end of the Waterfront Walk promenade.', 'Hujung selatan persiaran Laluan Tepi Air.', '滨水步行区海滨步道南端。', '濱水步行區海濱步道南端。'),
    accessNote: l('Enter from the reopened promenade-facing door. The nearby sample resurfacing stage is complete and the former hoarding outline is for reference.', 'Masuk melalui pintu menghadap persiaran yang dibuka semula. Peringkat penurapan semula contoh berdekatan telah selesai dan garisan penghadang terdahulu untuk rujukan.', '使用重新开放、面向海滨步道的入口；附近示例路面修复阶段已完成，原围挡轮廓仅供参考。', '使用重新開放、面向海濱步道的入口；附近示例路面修復階段已完成，原圍擋輪廓僅供參考。'),
    entrance: { x: 710, y: 250 }, sourceType: 'sample'
  },
  {
    id: 'B07', name: 'Seaside Cycle Care', category: 'service', operatingStatus: 'operatingDuringWorks', zoneId: 'Z04',
    openingHours: l('Wednesday–Monday, 09:00–18:00; Tuesday closed', 'Rabu–Isnin, 09:00–18:00; Selasa tutup', '周三至周一 09:00–18:00；周二休息', '週三至週一 09:00–18:00；週二休息'),
    locationDescription: l('East side of Waterfront Walk, facing the promenade.', 'Sebelah timur Laluan Tepi Air, menghadap persiaran.', '滨水步行区东侧，面向海滨步道。', '濱水步行區東側，面向海濱步道。'),
    accessNote: l('Use the promenade entrance and walk bicycles along the shared footway. The ordinary east approach has reopened in the completed sample zone.', 'Gunakan pintu masuk persiaran dan tuntun basikal sepanjang laluan bersama. Laluan masuk timur biasa telah dibuka semula di zon contoh yang selesai.', '使用海滨步道入口，并在共用步道上推行自行车；本已完成示例区域的常规东侧入口已恢复。', '使用海濱步道入口，並在共用步道上推行單車；本已完成示例區域的常規東側入口已恢復。'),
    entrance: { x: 780, y: 175 }, sourceType: 'sample'
  },
  {
    id: 'B08', name: 'Community Copy House', category: 'service', operatingStatus: 'operatingDuringWorks', zoneId: 'Z05',
    openingHours: l('Monday–Saturday, 09:00–18:30; Sunday closed', 'Isnin–Sabtu, 09:00–18:30; Ahad tutup', '周一至周六 09:00–18:30；周日休息', '週一至週六 09:00–18:30；週日休息'),
    locationDescription: l('East side of Community Crossing, beyond the temporary signals.', 'Sebelah timur Lintasan Komuniti, selepas lampu isyarat sementara.', '社区过街区东侧，临时信号灯之后。', '社區過街區東側，臨時信號燈之後。'),
    accessNote: l('Cross at the south temporary signals, follow the eastern footway and enter at the east-side door. Do not use the closed central turning pocket as a pedestrian route.', 'Melintas di lampu isyarat sementara selatan, ikut laluan timur dan masuk melalui pintu timur. Jangan gunakan ruang membelok tengah yang ditutup sebagai laluan pejalan kaki.', '在南侧临时信号灯处过街，沿东侧步道到东门；请勿将封闭的中央转弯车道当作步行路线。', '在南側臨時信號燈處過街，沿東側步道到東門；請勿將封閉的中央轉彎車道當作步行路線。'),
    entrance: { x: 845, y: 405 }, sourceType: 'sample'
  }
];

export const historyStrings = {
  en: {
    'history.submitted': 'The feedback was recorded. No review or action has taken place yet.',
    'history.review': 'The project team is checking the location and the reported access issue.',
    'history.progress': 'The issue has been passed to the contractor to improve temporary wayfinding and inspect the path.',
    'history.resolved': 'The entrance sign was repositioned and the temporary ramp was cleared. The project team recorded a follow-up check of the pedestrian route.'
  },
  ms: {
    'history.submitted': 'Maklum balas telah direkodkan. Semakan atau tindakan belum dilakukan.',
    'history.review': 'Pasukan projek sedang menyemak lokasi dan isu akses yang dilaporkan.',
    'history.progress': 'Isu telah diserahkan kepada kontraktor untuk menambah baik papan arah sementara dan memeriksa laluan.',
    'history.resolved': 'Papan tanda pintu masuk telah dialihkan dan tanjakan sementara telah dikosongkan. Pasukan projek merekodkan pemeriksaan susulan laluan pejalan kaki.'
  },
  'zh-Hans': {
    'history.submitted': '反馈已记录，尚未进行审核或采取处理行动。',
    'history.review': '项目团队正在核查地点及所报告的出入问题。',
    'history.progress': '问题已转交承包商，以改善临时指路标志并检查通道。',
    'history.resolved': '入口指示牌已调整位置，临时坡道上的障碍已清除。项目团队已记录步行路线的复查结果。'
  },
  'zh-Hant': {
    'history.submitted': '回饋已記錄，尚未進行審核或採取處理行動。',
    'history.review': '項目團隊正在核查地點及所報告的出入問題。',
    'history.progress': '問題已轉交承包商，以改善臨時指路標誌並檢查通道。',
    'history.resolved': '入口指示牌已調整位置，臨時坡道上的障礙已清除。項目團隊已記錄步行路線的複查結果。'
  }
};

export const sampleFeedback = [
  {
    schemaVersion: 1, id: 'FB-20261012-A1B2C3D4', category: 'enquiry', zoneId: 'Z01', email: null,
    title: 'Is the protected path suitable for a pushchair?',
    description: 'Please clarify whether the protected footway from Community Road to Kopi Corner has a step-free entrance and enough space for a pushchair.',
    titleTranslations: l('Is the protected path suitable for a pushchair?', 'Adakah laluan terlindung sesuai untuk kereta sorong bayi?', '有围护步道适合婴儿车通行吗？', '有圍護步道適合嬰兒車通行嗎？'),
    descriptionTranslations: l('Please clarify whether the protected footway from Community Road to Kopi Corner has a step-free entrance and enough space for a pushchair.', 'Sila jelaskan sama ada laluan terlindung dari Community Road ke Kopi Corner mempunyai pintu masuk tanpa anak tangga dan ruang mencukupi untuk kereta sorong bayi.', '请说明从 Community Road 到 Kopi Corner 的有围护步道是否设有无台阶入口，以及是否有足够空间供婴儿车通行。', '請說明從 Community Road 到 Kopi Corner 的有圍護步道是否設有無階梯入口，以及是否有足夠空間供嬰兒車通行。'),
    submittedAt: '2026-10-12T09:10:00+08:00', consentAcceptedAt: '2026-10-12T09:10:00+08:00', expectedReplyAt: null,
    history: [{ status: 'Submitted', timestamp: '2026-10-12T09:10:00+08:00', noteKey: 'history.submitted' }], sourceType: 'sample'
  },
  {
    schemaVersion: 1, id: 'FB-20261012-B2C3D4E5', category: 'complaint', zoneId: 'Z02', email: null,
    title: 'Market arcade entrance sign is hard to see',
    description: 'The temporary north arcade entrance sign is hidden behind the market noticeboard. Visitors may miss the accessible ramp beside it.',
    titleTranslations: l('Market arcade entrance sign is hard to see', 'Papan tanda pintu arked pasar sukar dilihat', '市集走廊入口标志不够醒目', '市集走廊入口標誌不夠醒目'),
    descriptionTranslations: l('The temporary north arcade entrance sign is hidden behind the market noticeboard. Visitors may miss the accessible ramp beside it.', 'Papan tanda pintu masuk arked utara sementara terlindung di belakang papan notis pasar. Pengunjung mungkin terlepas tanjakan akses di sebelahnya.', '北侧走廊的临时入口标志被市集告示板遮挡，访客可能错过旁边的无障碍坡道。', '北側走廊的臨時入口標誌被市集告示板遮擋，訪客可能錯過旁邊的無障礙坡道。'),
    submittedAt: '2026-10-12T10:20:00+08:00', consentAcceptedAt: '2026-10-12T10:20:00+08:00', expectedReplyAt: '2026-10-16T17:00:00+08:00',
    history: [
      { status: 'Submitted', timestamp: '2026-10-12T10:20:00+08:00', noteKey: 'history.submitted' },
      { status: 'In Review', timestamp: '2026-10-13T09:00:00+08:00', noteKey: 'history.review' }
    ], sourceType: 'sample'
  },
  {
    schemaVersion: 1, id: 'FB-20261012-C3D4E5F6', category: 'suggestion', zoneId: 'Z03', email: null,
    title: 'Add clear signs before the planned crossing change',
    description: 'Please add advance signs for the planned western pedestrian path at Kampung Baru Link so visitors can identify the replacement crossing before work begins.',
    titleTranslations: l('Add clear signs before the planned crossing change', 'Tambah papan tanda jelas sebelum perubahan lintasan yang dirancang', '请在计划调整过街点前增加清晰标志', '請在計劃調整過街點前增加清晰標誌'),
    descriptionTranslations: l('Please add advance signs for the planned western pedestrian path at Kampung Baru Link so visitors can identify the replacement crossing before work begins.', 'Sila tambah papan tanda awal bagi laluan pejalan kaki barat yang dirancang di Sambungan Kampung Baru supaya pengunjung dapat mengenal pasti lintasan gantian sebelum kerja bermula.', '请为 Kampung Baru 连接区计划中的西侧步道提前设置指示牌，让访客在开工前就能认出替代过街点。', '請為 Kampung Baru 連接區計劃中的西側步道提前設置指示牌，讓訪客在開工前就能認出替代過街點。'),
    submittedAt: '2026-10-12T11:30:00+08:00', consentAcceptedAt: '2026-10-12T11:30:00+08:00', expectedReplyAt: '2026-10-17T17:00:00+08:00',
    history: [
      { status: 'Submitted', timestamp: '2026-10-12T11:30:00+08:00', noteKey: 'history.submitted' },
      { status: 'In Review', timestamp: '2026-10-13T10:00:00+08:00', noteKey: 'history.review' },
      { status: 'In Progress', timestamp: '2026-10-14T14:00:00+08:00', noteKey: 'history.progress' }
    ], sourceType: 'sample'
  },
  {
    schemaVersion: 1, id: 'FB-20261012-D4E5F6A7', category: 'complaint', zoneId: 'Z05', email: null,
    title: 'Clear the ramp and improve the copy shop entrance sign',
    description: 'A temporary barrier partly blocks the south crossing ramp, and the sign for Community Copy House points toward the closed turning pocket. Please check both.',
    titleTranslations: l('Clear the ramp and improve the copy shop entrance sign', 'Kosongkan tanjakan dan perbaiki papan tanda pintu kedai salinan', '请清理坡道并改善复印店入口指示', '請清理坡道並改善影印店入口指示'),
    descriptionTranslations: l('A temporary barrier partly blocks the south crossing ramp, and the sign for Community Copy House points toward the closed turning pocket. Please check both.', 'Penghadang sementara menyekat sebahagian tanjakan lintasan selatan, dan papan tanda Community Copy House menghala ke ruang membelok yang ditutup. Sila periksa kedua-duanya.', '临时护栏部分挡住南侧过街点的坡道，Community Copy House 的指示牌又指向封闭的转弯车道，请检查这两处问题。', '臨時護欄部分擋住南側過街點的坡道，Community Copy House 的指示牌又指向封閉的轉彎車道，請檢查這兩處問題。'),
    submittedAt: '2026-10-12T12:40:00+08:00', consentAcceptedAt: '2026-10-12T12:40:00+08:00', expectedReplyAt: '2026-10-15T17:00:00+08:00',
    history: [
      { status: 'Submitted', timestamp: '2026-10-12T12:40:00+08:00', noteKey: 'history.submitted' },
      { status: 'In Review', timestamp: '2026-10-12T15:00:00+08:00', noteKey: 'history.review' },
      { status: 'In Progress', timestamp: '2026-10-13T11:00:00+08:00', noteKey: 'history.progress' },
      { status: 'Resolved', timestamp: '2026-10-14T16:00:00+08:00', noteKey: 'history.resolved' }
    ], sourceType: 'sample'
  }
];
