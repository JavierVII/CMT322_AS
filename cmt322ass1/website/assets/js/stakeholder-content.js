const strings = {
  "en": {
    "publishingRole": "Publishing role",
    "demoPublisher": "Project team · sample",
    "publisherNote": "Sample notice; not issued by a government agency or contractor.",
    "sourceNote": "The links below identify the published sources used for this summary. No publisher or contractor responsibility is inferred beyond those sources.",
    "rolesTitle": "Roles & responsibilities",
    "rolesBoundary": "Proposed responsibilities. Saved feedback is not forwarded to these parties.",
    "admin": "Platform administrator",
    "team": "Government / project team",
    "contractor": "Contractor",
    "adminDuty": "Maintain published content, register issues and coordinate handover.",
    "teamDuty": "Review reported issues, communicate project information and check the reported outcome.",
    "contractorDuty": "Inspect reported access problems and carry out assigned site improvements.",
    "sampleTeam": "Role: project team",
    "sampleContractor": "Role: contractor",
    "sampleFollowUp": "Roles: contractor improvements · project team follow-up",
    "localReceipt": "Saved in this browser only. No administrator, project team or contractor has received this feedback through the website.",
    "sampleBoundary": "Prewritten sample history. These roles do not represent an actual response to your feedback."
  },
  "ms": {
    "publishingRole": "Peranan penerbit",
    "demoPublisher": "Pasukan projek · contoh",
    "publisherNote": "Notis contoh; bukan terbitan agensi kerajaan atau kontraktor.",
    "sourceNote": "Pautan di bawah menyenaraikan sumber terbitan yang digunakan untuk ringkasan ini. Tanggungjawab penerbit atau kontraktor tidak diandaikan di luar sumber tersebut.",
    "rolesTitle": "Peranan & tanggungjawab",
    "rolesBoundary": "Tanggungjawab yang dicadangkan. Maklum balas tersimpan tidak dihantar kepada pihak ini.",
    "admin": "Pentadbir platform",
    "team": "Kerajaan / pasukan projek",
    "contractor": "Kontraktor",
    "adminDuty": "Menyelenggara kandungan terbitan, mendaftarkan isu dan menyelaras penyerahan.",
    "teamDuty": "Menyemak isu yang dilaporkan, menyampaikan maklumat projek dan memeriksa hasil yang dilaporkan.",
    "contractorDuty": "Memeriksa masalah akses yang dilaporkan dan melaksanakan penambahbaikan tapak yang ditugaskan.",
    "sampleTeam": "Peranan: pasukan projek",
    "sampleContractor": "Peranan: kontraktor",
    "sampleFollowUp": "Peranan: penambahbaikan oleh kontraktor · semakan susulan pasukan projek",
    "localReceipt": "Disimpan dalam pelayar ini sahaja. Tiada pentadbir, pasukan projek atau kontraktor menerima maklum balas ini melalui laman web.",
    "sampleBoundary": "Sejarah contoh pratulis. Peranan ini bukan respons sebenar kepada maklum balas anda."
  },
  "zh-Hans": {
    "publishingRole": "发布角色",
    "demoPublisher": "项目团队 · 示例",
    "publisherNote": "此公告为示例，非政府机构或施工方发布。",
    "sourceNote": "以下链接列出本摘要采用的原始资料。不根据这些资料推断额外的发布方或施工方责任。",
    "rolesTitle": "职责分工",
    "rolesBoundary": "以下为职责设计，已保存的反馈不会转交给这些参与方。",
    "admin": "平台管理员",
    "team": "政府／项目团队",
    "contractor": "施工方／承包商",
    "adminDuty": "维护发布内容、登记问题并协调转交。",
    "teamDuty": "核查反馈问题、发布项目信息，并复查所报告的处理结果。",
    "contractorDuty": "检查所报告的出入问题，执行分派的现场改善工作。",
    "sampleTeam": "参与角色：项目团队",
    "sampleContractor": "參與角色：施工方／承包商",
    "sampleFollowUp": "参与角色：施工方整改 · 项目团队复查",
    "localReceipt": "仅保存在当前浏览器中。管理员、项目团队和施工方均未通过本网站收到这条反馈。",
    "sampleBoundary": "以下为预设的示例处理记录，不代表对您反馈的实际回复。"
  },
  "zh-Hant": {
    "publishingRole": "發布角色",
    "demoPublisher": "項目團隊 · 示例",
    "publisherNote": "此公告為示例，非政府機構或施工方發布。",
    "sourceNote": "以下連結列出本摘要採用的原始資料。不根據這些資料推斷額外的發布方或施工方責任。",
    "rolesTitle": "職責分工",
    "rolesBoundary": "以下為職責設計，已儲存的回饋不會轉交給這些參與方。",
    "admin": "平台管理員",
    "team": "政府／項目團隊",
    "contractor": "施工方／承包商",
    "adminDuty": "維護發布內容、登記問題並協調轉交。",
    "teamDuty": "核查回饋問題、發布項目資訊，並複查所報告的處理結果。",
    "contractorDuty": "檢查所報告的出入問題，執行分派的現場改善工作。",
    "sampleTeam": "參與角色：項目團隊",
    "sampleContractor": "參與角色：施工方／承包商",
    "sampleFollowUp": "參與角色：施工方整改 · 項目團隊複查",
    "localReceipt": "僅儲存在目前瀏覽器中。管理員、項目團隊和施工方均未透過本網站收到這條回饋。",
    "sampleBoundary": "以下為預設的示例處理紀錄，不代表對您回饋的實際回覆。"
  }
};

export const stakeholderText = locale => strings[locale] ?? strings.en;

// Presentation metadata only. A known recorded sample note is required;
// roles never create a history event or imply institutional receipt.
export function sampleRoleKey(record, event) {
  if (!event || record?.sourceType !== 'sample' || !record.history?.includes(event)) return null;
  const roles = {
    'In Review': ['history.review', 'sampleTeam'],
    'In Progress': ['history.progress', 'sampleContractor'],
    Resolved: ['history.resolved', 'sampleFollowUp']
  };
  const role = roles[event.status];
  return role?.[0] === event.noteKey ? role[1] : null;
}
