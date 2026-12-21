import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'../..');
const locales=['en','ms','zh-Hans','zh-Hant'];
async function update(file,exportName,rows) {
  const filename=path.join(root,'assets/js',file);
  const mod=await import(pathToFileURL(filename));
  const values=exportName==='stakeholderText'?Object.fromEntries(locales.map(l=>[l,{...mod.stakeholderText(l)}])):mod[exportName];
  for(const [key,translations] of Object.entries(rows)) locales.forEach((l,i)=>{values[l][key]=translations[i];});
  const source=await fs.readFile(filename,'utf8');
  const start=source.indexOf('{');
  const end=source.indexOf('\n};',start)+3;
  await fs.writeFile(filename,source.slice(0,start)+JSON.stringify(values,null,2)+';'+source.slice(end),'utf8');
}
await update('course-strings.js','courseStrings',{
  guideText:['Choose a station or work area, then switch the barrier, vehicle and pedestrian layers. Select a shop to see its access point.','Pilih stesen atau kawasan kerja, kemudian tukar lapisan penghadang, kenderaan dan pejalan kaki. Pilih kedai untuk melihat titik aksesnya.','选择车站或施工情境，再切换围挡、车辆和行人图层。选择商家可查看接入点。','選擇車站或施工情境，再切換圍擋、車輛和行人圖層。選擇商家可查看接入點。'],
  noneRelated:['No announcements are linked to this station.','Tiada pengumuman berkaitan stesen ini.','本站暂无关联公告。','本站暫無關聯公告。'],
  directoryText:['Find shops along the line, check opening hours and plan access during works.','Cari kedai sepanjang laluan, semak waktu operasi dan rancang akses semasa kerja.','查找沿线商家，了解营业时间和施工期间的出入安排。','查找沿線商家，了解營業時間和施工期間的出入安排。'],
  snapshot:['As of','Setakat','资料日期','資料日期'],
  demo:['Sample data','Data contoh','示例数据','示例資料'],
  official:['Official references','Rujukan rasmi','官方资料','官方資料'],
  demoNotice:['Sample data: construction arrangements and shops are fictional; routes follow the real road network.','Data contoh: aturan pembinaan dan kedai ialah rekaan; laluan mengikuti rangkaian jalan sebenar.','示例数据：施工安排与商家为虚构，路线参考真实路网。','示例資料：施工安排與商家為虛構，路線參考真實路網。'],
  officialNotice:['Published sources, with their original dates and verification notes.','Sumber terbitan berserta tarikh asal dan catatan pengesahan.','已发布的来源资料，保留原始日期与核查说明。','已發布的來源資料，保留原始日期與核查說明。'],
  entrance:['Shop access point','Titik akses kedai','商家接入点','商家接入點'],
  scenario:['Work area','Kawasan kerja','施工情境','施工情境'],
  choose:['Choose a work area','Pilih kawasan kerja','选择施工情境','選擇施工情境'],
  completion:['Expected completion','Jangkaan siap','预计完成','預計完成'],
  none:['No work scenario is available at this station. Choose a highlighted area above.','Tiada senario kerja di stesen ini. Pilih kawasan yang ditandakan di atas.','本站暂无施工情境，请选择上方标出的区域。','本站暫無施工情境，請選擇上方標出的區域。'],
  detail:['Work details','Butiran kerja','施工详情','施工詳情'],
  geometry:['Routes follow saved OpenStreetMap roads and paths. Work boundaries and shop connections are illustrative, not surveyed works or on-site navigation.','Laluan mengikuti jalan dan laluan OpenStreetMap tersimpan. Sempadan kerja dan sambungan kedai ialah ilustrasi, bukan kerja hasil ukur atau navigasi di lokasi.','路线参考已保存的 OpenStreetMap 道路与路径；围挡范围和商家接入为示意，不可用于现场导航。','路線參考已儲存的 OpenStreetMap 道路與路徑；圍擋範圍和商家接入為示意，不可用於現場導航。'],
  businesses:['Shops & access points','Kedai & titik akses','商家与接入点','商家與接入點'],
  announcements:['Related announcements','Pengumuman berkaitan','相关公告','相關公告'],
  sourceDate:['Published','Diterbitkan','发布日期','發布日期'],
  period:['Work period','Tempoh kerja','施工时段','施工時段'],
  status:['Status','Status','状态','狀態'],
  open:['Open during works','Dibuka semasa kerja','施工期间营业','施工期間營業'],
  closed:['Temporarily closed','Ditutup sementara','暂时停业','暫時停業'],
  hours:['Opening hours','Waktu operasi','营业时间','營業時間'],
  recenter:['Show work area','Lihat kawasan kerja','查看施工情境','查看施工情境'],
  homeTitle:['Plan your journey around construction','Rancang perjalanan semasa pembinaan','让施工期间的出行更从容','讓施工期間的出行更從容'],
  homeText:['See work areas, vehicle diversions and pedestrian access on one map. Find nearby shops and share a concern about the same location.','Lihat kawasan kerja, lencongan kenderaan dan akses pejalan kaki pada satu peta. Cari kedai berdekatan dan kongsi kebimbangan tentang lokasi yang sama.','在同一张地图查看施工范围、车辆绕行和行人通道，查找附近商家，也可针对相关地点反馈问题。','在同一張地圖查看施工範圍、車輛繞行和行人通道，查找附近商家，也可針對相關地點回饋問題。'],
  homeAction:['Explore the impact map','Terokai peta kesan','查看施工影响地图','查看施工影響地圖'],
  latest:['Community announcements','Pengumuman komuniti','社区公告','社區公告'],
  marker:['Work area location','Lokasi kawasan kerja','施工情境位置','施工情境位置'],
  modeHint:['Switch between sample data and published official references.','Tukar antara data contoh dan rujukan rasmi yang diterbitkan.','可切换示例数据与已发布的官方资料。','可切換示例資料與已發布的官方資料。'],
  allScenarios:['Five work areas along the line','Lima kawasan kerja sepanjang laluan','沿线五个施工情境','沿線五個施工情境'],
  dailyWindow:['Daily hours','Waktu harian','每日时段','每日時段'],
  selectedBusiness:['Selected shop','Kedai dipilih','所选商家','所選商家']
});
await update('common-strings.js','strings',{
  'common.course':['Penang · Malaysia','Pulau Pinang · Malaysia','槟城 · 马来西亚','檳城 · 馬來西亞'],
  'common.demo':['About the data','Tentang data','资料说明','資料說明'],
  'common.demoText':['Sample construction arrangements and shops are fictional. Official references identify their published sources.','Aturan pembinaan dan kedai contoh ialah rekaan. Rujukan rasmi menyatakan sumber terbitannya.','示例施工安排与商家为虚构；官方资料保留其发布来源。','示例施工安排與商家為虛構；官方資料保留其發布來源。'],
  'common.footerNote':['Independent community information portal','Portal maklumat komuniti bebas','独立社区信息平台','獨立社區資訊平台'],
  'common.demoSummary':['About the data','Tentang data','资料说明','資料說明']
});
await update('feedback-strings.js','strings',{
  'fb.intro':['Share a construction concern, ask a question or suggest an improvement.','Kongsi kebimbangan tentang pembinaan, ajukan soalan atau cadangkan penambahbaikan.','反映施工疑虑、提出问题或分享改善建议。','反映施工疑慮、提出問題或分享改善建議。'],
  'fb.locationHelp':['Select the station nearest to the issue and describe the exact location above.','Pilih stesen terdekat dengan isu dan nyatakan lokasi tepat dalam penerangan di atas.','选择问题附近的车站，并在描述中说明具体位置。','選擇問題附近的車站，並在描述中說明具體位置。'],
  'fb.locationPending':['S17 station coordinates are unverified. Feedback can be associated with its name.','Koordinat stesen S17 belum disahkan. Maklum balas boleh dikaitkan dengan nama stesen.','S17 站址坐标尚未核实，可按站名关联反馈。','S17 站址座標尚未核實，可按站名關聯回饋。'],
  'fb.emailHelp':['Maximum 254 characters. Email notifications are not available.','Maksimum 254 aksara. Pemberitahuan e-mel tidak tersedia.','最多 254 个字符，暂不发送邮件通知。','最多 254 個字元，暫不寄送郵件通知。'],
  'fb.demoTitle':['Before you save','Sebelum menyimpan','保存须知','儲存須知'],
  'fb.demoText':['Your feedback stays in this browser and is not sent to a government agency or contractor. Avoid sensitive personal information.','Maklum balas kekal dalam pelayar ini dan tidak dihantar kepada agensi kerajaan atau kontraktor. Elakkan maklumat peribadi sensitif.','反馈仅保存在当前浏览器，不会发送给政府机构或施工方。请勿填写敏感个人资料。','回饋僅儲存在目前瀏覽器，不會傳送給政府機構或施工方。請勿填寫敏感個人資料。'],
  'fb.consent':['I understand how my feedback will be saved. *','Saya memahami cara maklum balas saya disimpan. *','我已了解反馈的保存方式。*','我已了解回饋的儲存方式。*'],
  'fb.error.consent':['Please confirm that you understand how your feedback is saved.','Sila sahkan bahawa anda memahami cara maklum balas disimpan.','请确认已了解反馈的保存方式。','請確認已了解回饋的儲存方式。'],
  'fb.statusNote':['New records remain Submitted. No automatic review or reply deadline is provided.','Rekod baharu kekal Dihantar. Tiada semakan automatik atau tarikh akhir jawapan.','新反馈保持“已提交”，不会自动审核或生成答复期限。','新回饋保持「已提交」，不會自動審核或產生答覆期限。'],
  'tr.intro':['Enter your feedback ID to view the saved record and its progress.','Masukkan ID maklum balas untuk melihat rekod tersimpan dan kemajuannya.','输入反馈编号，查看已保存的内容与进度。','輸入回饋編號，查看已儲存的內容與進度。'],
  'tr.samples':['Sample records','Rekod contoh','示例记录','示例紀錄'],
  'tr.sample':['Sample record','Rekod contoh','示例记录','示例紀錄'],
  'tr.sampleHelp':['Four fictional records illustrate the stages of a feedback response.','Empat rekod rekaan menunjukkan peringkat pengendalian maklum balas.','四条虚构记录展示反馈处理的不同阶段。','四筆虛構紀錄展示回饋處理的不同階段。'],
  'tr.localTitle':['Accessing your saved records','Mengakses rekod tersimpan','如何找回记录','如何找回紀錄'],
  'tr.demoNote':['New feedback remains Submitted. Records are not sent to an agency and have no automatic status updates or reply deadline.','Maklum balas baharu kekal Dihantar. Rekod tidak dihantar kepada agensi dan tiada kemas kini status automatik atau tarikh akhir jawapan.','新反馈保持“已提交”，不发送给机构，也不会自动更新状态或生成答复期限。','新回饋保持「已提交」，不傳送給機構，也不會自動更新狀態或產生答覆期限。']
});
await update('stakeholder-content.js','stakeholderText',{
  publishingRole:['Publishing role','Peranan penerbit','发布角色','發布角色'],
  demoPublisher:['Project team · sample','Pasukan projek · contoh','项目团队 · 示例','項目團隊 · 示例'],
  publisherNote:['Sample notice; not issued by a government agency or contractor.','Notis contoh; bukan terbitan agensi kerajaan atau kontraktor.','此公告为示例，非政府机构或施工方发布。','此公告為示例，非政府機構或施工方發布。'],
  rolesTitle:['Roles & responsibilities','Peranan & tanggungjawab','职责分工','職責分工'],
  rolesBoundary:['Proposed responsibilities. Saved feedback is not forwarded to these parties.','Tanggungjawab yang dicadangkan. Maklum balas tersimpan tidak dihantar kepada pihak ini.','以下为职责设计，已保存的反馈不会转交给这些参与方。','以下為職責設計，已儲存的回饋不會轉交給這些參與方。'],
  team:['Government / project team','Kerajaan / pasukan projek','政府／项目团队','政府／項目團隊'],
  adminDuty:['Maintain published content, register issues and coordinate handover.','Menyelenggara kandungan terbitan, mendaftarkan isu dan menyelaras penyerahan.','维护发布内容、登记问题并协调转交。','維護發布內容、登記問題並協調轉交。'],
  contractorDuty:['Inspect reported access problems and carry out assigned site improvements.','Memeriksa masalah akses yang dilaporkan dan melaksanakan penambahbaikan tapak yang ditugaskan.','检查所报告的出入问题，执行分派的现场改善工作。','檢查所報告的出入問題，執行分派的現場改善工作。'],
  sampleBoundary:['Prewritten sample history. These roles do not represent an actual response to your feedback.','Sejarah contoh pratulis. Peranan ini bukan respons sebenar kepada maklum balas anda.','以下为预设的示例处理记录，不代表对您反馈的实际回复。','以下為預設的示例處理紀錄，不代表對您回饋的實際回覆。']
});
console.log('Refined four-language service copy in four dictionaries.');
