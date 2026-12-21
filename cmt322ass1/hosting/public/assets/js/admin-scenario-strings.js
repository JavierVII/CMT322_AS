import {announcementAdminStrings} from './admin-announcement-strings.js';

const rows={
  navScenarios:['Works scenarios','Senario kerja','施工情境','施工情境'],
  title:['Works scenario management','Pengurusan senario kerja','施工情境管理','施工情境管理'],
  intro:['Update the schedule and access information for the five mapped works scenarios.','Kemas kini jadual dan maklumat akses bagi lima senario kerja pada peta.','维护五个地图施工情境的时段、状态和通行说明。','維護五個地圖施工情境的時段、狀態及通行說明。'],
  gateIntro:['Sign in to manage feedback, announcements, businesses and works scenarios. Access is limited to approved administrators.','Log masuk untuk mengurus maklum balas, pengumuman, perniagaan dan senario kerja. Akses terhad kepada pentadbir yang diluluskan.','登录后可管理反馈、公告、商家和施工情境。仅授权管理员可进入。','登入後可管理回饋、公告、商家及施工情境。僅授權管理員可進入。'],
  collection:['Mapped works scenarios','Senario kerja pada peta','地图施工情境','地圖施工情境'],
  count:['{count} scenarios','{count} senario','{count} 个施工情境','{count} 個施工情境'],
  search:['Find a scenario','Cari senario','查找施工情境','尋找施工情境'],searchHint:['Title, ID or station','Tajuk, ID atau stesen','标题、编号或车站','標題、編號或車站'],
  choose:['Choose a works scenario','Pilih senario kerja','选择施工情境','選擇施工情境'],chooseHelp:['Select one of the five mapped scenarios to edit its schedule and four-language access information.','Pilih satu daripada lima senario dipetakan untuk menyunting jadual dan maklumat akses dalam empat bahasa.','选择一个已有施工情境，编辑时段和四语通行说明。','選擇一個已有施工情境，編輯時段及四語通行說明。'],
  noResults:['No matching scenarios','Tiada senario sepadan','没有匹配的施工情境','沒有符合的施工情境'],empty:['No scenarios are available. Refresh to try again.','Tiada senario tersedia. Muat semula untuk mencuba lagi.','暂无可用施工情境，请刷新重试。','暫無可用施工情境，請重新整理後再試。'],back:['Back to works scenarios','Kembali ke senario kerja','返回施工情境列表','返回施工情境列表'],
  publication:['Schedule and status','Jadual dan status','施工安排与状态','施工安排與狀態'],status:['Works status','Status kerja','施工状态','施工狀態'],planned:['Planned','Dirancang','计划中','計劃中'],inProgress:['In progress','Sedang dijalankan','施工中','施工中'],completed:['Completed','Selesai','已完成','已完成'],expectedCompletionAt:['Expected completion','Jangkaan siap','预计完工日期','預計完工日期'],
  fixedDetails:['Fixed location and route','Lokasi dan laluan tetap','固定地点与路线','固定地點與路線'],
  mapHelp:['The title, station and saved map routes are fixed. Saving here updates this scenario only; announcements and business details are managed separately.','Tajuk, stesen dan laluan peta yang disimpan adalah tetap. Simpanan di sini hanya mengemas kini senario ini; pengumuman dan butiran perniagaan diurus secara berasingan.','标题、车站和已保存的地图路线固定。此处只更新本施工情境；公告和商家资料需在各自模块维护。','標題、車站及已儲存的地圖路線固定。此處只更新本施工情境；公告及商家資料需在各自模組維護。'],
  content:['Scenario and access information','Maklumat senario dan akses','情境与通行说明','情境與通行說明'],description:['Works description','Penerangan kerja','施工情境说明','施工情境說明'],vehicleAccess:['Vehicle access','Akses kenderaan','车辆通行说明','車輛通行說明'],pedestrianAccess:['Pedestrian access','Akses pejalan kaki','行人通行说明','行人通行說明'],businessAccess:['Business access','Akses perniagaan','商家出入说明','商家出入說明'],
  map:['View this scenario on the map','Lihat senario ini pada peta','在地图查看此情境','在地圖查看此情境'],
  saved:['Scenario saved. Its schedule and access information have been updated.','Senario disimpan. Jadual dan maklumat aksesnya telah dikemas kini.','施工情境已保存，时段与通行说明已更新。','施工情境已儲存，時段及通行說明已更新。'],
  conflict:['This scenario changed elsewhere. Your draft is kept. Load the latest version and review it before saving again.','Senario ini berubah di tempat lain. Draf dikekalkan. Muat versi terkini dan semak sebelum menyimpan semula.','此施工情境已被其他操作更新。你的草稿已保留；请载入最新版本，对照检查后再保存。','此施工情境已被其他操作更新。你的草稿已保留；請載入最新版本，對照檢查後再儲存。'],
  original:['Original scenario','Senario asal','初始施工情境','初始施工情境'],completionOrder:['Expected completion cannot be before the works start date.','Jangkaan siap tidak boleh sebelum tarikh kerja bermula.','预计完工日期不能早于施工开始日期。','預計完工日期不能早於施工開始日期。'],
  unavailable:['Works scenarios could not be loaded. Try again shortly.','Senario kerja tidak dapat dimuatkan. Cuba lagi sebentar nanti.','施工情境暂时无法加载，请稍后重试。','施工情境暫時無法載入，請稍後重試。'],errorMissing:['This scenario could not be found. Refresh the list.','Senario ini tidak ditemui. Muat semula senarai.','未找到此施工情境，请刷新列表。','未找到此施工情境，請重新整理列表。']
};
export const scenarioAdminStrings=Object.fromEntries(['en','ms','zh-Hans','zh-Hant'].map((code,i)=>[code,{...announcementAdminStrings[code],...Object.fromEntries(Object.entries(rows).map(([key,values])=>[key,values[i]]))}]));
