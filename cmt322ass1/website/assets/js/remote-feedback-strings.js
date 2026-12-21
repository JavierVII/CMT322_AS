import { locale, t } from './i18n.js';

export const remoteFeedbackStrings = {
  en: {
    copyKey: 'Copy key only', keyCopied: 'Private key copied. Paste it into the tracking form.', manualTrack: 'Open the tracking page in a new tab, then paste your private key there. Your feedback ID is already included. Keep this receipt open until you have saved both details.',
    'fb.submit': 'Submit & track feedback', 'fb.submitting': 'Submitting feedback…', 'fb.error.consent': 'Please agree to send your feedback to the website administrators.',
    'fb.demoTitle': 'Before you submit', 'fb.demoText': 'Your feedback is saved securely on this website for its administrators to review. This is not an official government or contractor reporting channel. Avoid sensitive personal information.',
    'fb.consent': 'I agree to send this feedback to the website administrators. *',
    'fb.step1': 'Your feedback is saved on the server.', 'fb.step2': 'Keep your feedback ID and private query key.', 'fb.step3': 'Use the tracking page to read administrator updates.',
    'fb.localTitle': 'Keep your private query key', 'fb.localText': 'The ID and private key let you query this feedback on another device without an account. Anyone with both can read the record. Save them privately; a lost key cannot be recovered by email.',
    'fb.statusNote': 'New feedback starts as Submitted. Only an administrator can update its status. No automatic review or reply deadline is promised.',
    'tr.intro': 'Use your feedback ID and private query key to view the record and its progress.',
    'tr.localTitle': 'Accessing new and older records', 'tr.localText': 'New feedback is stored on the server and can be queried on another device with its ID and private key. Older browser-only feedback remains on its original browser and website address; it is not uploaded. Reference records remain read-only.',
    remote: 'Received by this website', remoteReceipt: 'Saved on the server. Status changes and replies appear only after an administrator records them.',
    key: 'Private query key', keyHelp: 'Saved keys are restored on this browser. On another device, paste the 64-character key. Older local and reference records do not need a key.', show: 'Show key', hide: 'Hide key',
    copy: 'Copy ID and key', copied: 'ID and key copied. Keep them private.', copyFallback: 'Copy is unavailable. Select and copy the ID and key below manually.', receipt: 'Keep your query details', saved: 'Feedback submitted', savedText: 'Your record is saved on the server and starts as Submitted.', storageNotice: 'This browser could not save your private key. Copy the ID and key before leaving or refreshing this page.', openTrack: 'View submitted feedback', privacy: 'Do not share this key publicly. It grants access to your feedback.',
    loading: 'Checking your feedback…', refresh: 'Check for updates', checkedAt: 'Last checked: {time}', publicReply: 'Administrator reply', skipped: 'Not required', history: 'Only recorded actions have a time. A consultation can be resolved without site work.',
    retry: 'Retry the same submission', retryNote: 'The server response could not be confirmed. Your original submission is kept unchanged. Retry safely to confirm it without creating a duplicate. Keep this page open; do not refresh until the result is confirmed.',
    'error.keyRequired': 'Enter the private query key saved with this feedback. The ID alone cannot open a server record.', 'error.keyInvalid': 'Enter the complete 64-character private key.', 'error.notFound': 'No accessible record matches this ID and key. Check both details and try again.',
    'error.network': 'The server could not be reached. Check your connection and try again.', 'error.unavailable': 'The feedback service is temporarily unavailable. Please try again.', 'error.validation': 'Please check the highlighted fields and submit again.', 'error.requestConflict': 'This submission could not be confirmed because its saved request details differ. The original request has not been overwritten.', 'error.rateLimited': 'Too many requests. Please wait a moment before trying again.', 'error.csrf': 'The request could not be verified. Keep a copy of your text, reload this page and try again.', 'error.crypto': 'This browser could not create a secure query key. Use a current browser on the secure website.',
    roles: 'Administrators review and record updates here. Project team and contractor assignments are coordination records; they do not mean an external organisation has received or completed work.',
  },
  ms: {
    copyKey: 'Salin kunci sahaja', keyCopied: 'Kunci peribadi disalin. Tampal dalam borang penjejakan.', manualTrack: 'Buka halaman penjejakan dalam tab baharu, kemudian tampal kunci peribadi di situ. ID maklum balas sudah disertakan. Biarkan resit ini terbuka sehingga kedua-dua butiran disimpan.',
    'fb.submit': 'Hantar & jejak maklum balas', 'fb.submitting': 'Menghantar maklum balas…', 'fb.error.consent': 'Sila setuju untuk menghantar maklum balas kepada pentadbir laman.',
    'fb.demoTitle': 'Sebelum menghantar', 'fb.demoText': 'Maklum balas disimpan dengan selamat pada laman ini untuk semakan pentadbirnya. Ini bukan saluran laporan rasmi kerajaan atau kontraktor. Elakkan maklumat peribadi sensitif.',
    'fb.consent': 'Saya bersetuju menghantar maklum balas ini kepada pentadbir laman. *',
    'fb.step1': 'Maklum balas disimpan pada pelayan.', 'fb.step2': 'Simpan ID dan kunci pertanyaan peribadi anda.', 'fb.step3': 'Lihat kemas kini pentadbir pada halaman penjejakan.',
    'fb.localTitle': 'Simpan kunci pertanyaan anda', 'fb.localText': 'ID dan kunci membolehkan pertanyaan pada peranti lain tanpa akaun. Sesiapa yang memiliki kedua-duanya boleh membaca rekod. Simpan secara peribadi; kunci yang hilang tidak boleh dipulihkan melalui e-mel.',
    'fb.statusNote': 'Maklum balas baharu bermula sebagai Dihantar. Hanya pentadbir boleh mengemas kini status. Tiada semakan automatik atau tarikh akhir jawapan dijanjikan.',
    'tr.intro': 'Gunakan ID dan kunci pertanyaan peribadi untuk melihat rekod serta kemajuannya.',
    'tr.localTitle': 'Mengakses rekod baharu dan lama', 'tr.localText': 'Maklum balas baharu disimpan pada pelayan dan boleh dicari pada peranti lain dengan ID dan kuncinya. Maklum balas lama yang disimpan dalam pelayar kekal pada pelayar dan alamat asal; ia tidak dimuat naik. Rekod rujukan kekal baca sahaja.',
    remote: 'Diterima oleh laman ini', remoteReceipt: 'Disimpan pada pelayan. Perubahan status dan jawapan hanya dipaparkan selepas direkodkan oleh pentadbir.',
    key: 'Kunci pertanyaan peribadi', keyHelp: 'Kunci tersimpan dipulihkan dalam pelayar ini. Pada peranti lain, tampal kunci 64 aksara. Rekod tempatan lama dan rujukan tidak memerlukan kunci.', show: 'Tunjukkan kunci', hide: 'Sembunyikan kunci',
    copy: 'Salin ID dan kunci', copied: 'ID dan kunci disalin. Simpan secara peribadi.', copyFallback: 'Salinan automatik tidak tersedia. Pilih dan salin ID serta kunci di bawah secara manual.', receipt: 'Simpan butiran pertanyaan', saved: 'Maklum balas dihantar', savedText: 'Rekod disimpan pada pelayan dan bermula sebagai Dihantar.', storageNotice: 'Pelayar ini tidak dapat menyimpan kunci anda. Salin ID dan kunci sebelum meninggalkan atau memuat semula halaman ini.', openTrack: 'Lihat maklum balas dihantar', privacy: 'Jangan kongsi kunci ini secara terbuka. Ia memberikan akses kepada maklum balas anda.',
    loading: 'Menyemak maklum balas…', refresh: 'Semak kemas kini', checkedAt: 'Semakan terakhir: {time}', publicReply: 'Jawapan pentadbir', skipped: 'Tidak diperlukan', history: 'Hanya tindakan yang direkodkan mempunyai masa. Pertanyaan boleh diselesaikan tanpa kerja tapak.',
    retry: 'Cuba semula penghantaran yang sama', retryNote: 'Jawapan pelayan belum dapat disahkan. Penghantaran asal dikekalkan tanpa perubahan. Cuba semula dengan selamat untuk mengesahkannya tanpa rekod pendua. Biarkan halaman ini terbuka; jangan muat semula sehingga hasil disahkan.',
    'error.keyRequired': 'Masukkan kunci peribadi yang disimpan bersama maklum balas ini. ID sahaja tidak boleh membuka rekod pelayan.', 'error.keyInvalid': 'Masukkan kunci peribadi lengkap 64 aksara.', 'error.notFound': 'Tiada rekod yang boleh diakses sepadan dengan ID dan kunci ini. Semak kedua-duanya dan cuba lagi.',
    'error.network': 'Pelayan tidak dapat dihubungi. Semak sambungan dan cuba lagi.', 'error.unavailable': 'Perkhidmatan maklum balas tidak tersedia buat sementara waktu. Sila cuba lagi.', 'error.validation': 'Semak medan yang ditandakan dan hantar semula.', 'error.requestConflict': 'Penghantaran tidak dapat disahkan kerana butiran permintaan tersimpan berbeza. Permintaan asal tidak ditulis ganti.', 'error.rateLimited': 'Terlalu banyak permintaan. Tunggu sebentar sebelum mencuba lagi.', 'error.csrf': 'Permintaan tidak dapat disahkan. Simpan salinan teks, muat semula halaman dan cuba lagi.', 'error.crypto': 'Pelayar tidak dapat menjana kunci selamat. Gunakan pelayar terkini pada laman selamat.',
    roles: 'Pentadbir menyemak dan merekod kemas kini di sini. Penugasan pasukan projek dan kontraktor ialah rekod penyelarasan; ia tidak bermaksud organisasi luar telah menerima atau menyelesaikan kerja.',
  },
  'zh-Hans': {
    copyKey: '仅复制密钥', keyCopied: '密钥已复制，请粘贴到跟踪页的密钥栏。', manualTrack: '在新标签页打开跟踪页后，手动粘贴私密密钥；反馈编号已带入。请先保留此回执页，确认编号和密钥都已保存后再关闭。',
    'fb.submit': '提交并跟踪反馈', 'fb.submitting': '正在提交反馈…', 'fb.error.consent': '请同意将反馈发送给本站管理员。',
    'fb.demoTitle': '提交须知', 'fb.demoText': '反馈将保存在本站服务器，供本站管理员审核。这里不是政府或施工方的官方报事渠道，请勿填写敏感个人资料。', 'fb.consent': '我同意将这条反馈发送给本站管理员。*',
    'fb.step1': '反馈保存至服务器。', 'fb.step2': '保留反馈编号和私密查询密钥。', 'fb.step3': '在跟踪页查看管理员记录的进展。', 'fb.localTitle': '保管查询密钥', 'fb.localText': '凭编号和密钥，无须登录即可在其他设备查询。任何同时持有两者的人都能查看记录。请妥善保管，密钥丢失后无法通过邮箱找回。', 'fb.statusNote': '新反馈初始仅为“已提交”，只有管理员操作后才更新状态，不承诺自动受理或答复期限。',
    'tr.intro': '使用反馈编号和私密查询密钥，查看记录与处理进展。', 'tr.localTitle': '如何查询新旧记录', 'tr.localText': '新反馈保存在服务器，可凭编号和密钥跨设备查询。旧的浏览器本地反馈仍留在原浏览器和原网站地址，不会自动上传；参考记录保持只读。',
    remote: '本站已收到', remoteReceipt: '已保存至服务器。只有管理员记录操作后，状态和回复才会更新。', key: '私密查询密钥', keyHelp: '本浏览器会恢复已保存的密钥。其他设备请粘贴完整 64 位密钥；旧本地记录和参考记录无需密钥。', show: '显示密钥', hide: '隐藏密钥', copy: '复制编号与密钥', copied: '编号与密钥已复制，请私下保存。', copyFallback: '无法自动复制，请手动选择并复制下方编号与密钥。', receipt: '保留查询资料', saved: '反馈已提交', savedText: '记录已保存至服务器，当前状态为“已提交”。', storageNotice: '本浏览器无法保存密钥，请在离开或刷新本页前复制编号与密钥。', openTrack: '查看已提交的反馈', privacy: '请勿公开分享密钥，持有者可查看你的反馈。',
    loading: '正在查询反馈…', refresh: '查询最新进展', checkedAt: '最近查询：{time}', publicReply: '管理员回复', skipped: '无需此阶段', history: '只有实际记录的操作才显示时间；咨询答复可不经过现场处理阶段。', retry: '重试同一条提交', retryNote: '暂时无法确认服务器是否收到。本次提交内容已保持不变，可安全重试确认，不会另建重复记录。请保持本页打开，在结果确认前不要刷新。',
    'error.keyRequired': '请输入提交时保存的私密查询密钥，仅凭编号无法查看服务器记录。', 'error.keyInvalid': '请输入完整的 64 位查询密钥。', 'error.notFound': '未找到与该编号和密钥匹配的可访问记录，请检查两项资料后重试。', 'error.network': '无法连接服务器，请检查网络后重试。', 'error.unavailable': '反馈服务暂时不可用，请稍后重试。', 'error.validation': '请检查标出的填写项后重新提交。', 'error.requestConflict': '已保存的请求资料不一致，无法确认本次提交；原请求未被覆盖。', 'error.rateLimited': '请求过于频繁，请稍等片刻后重试。', 'error.csrf': '无法验证本次请求，请保留文字后刷新页面重试。', 'error.crypto': '浏览器无法生成安全密钥，请在 HTTPS 网站中使用新版浏览器。', roles: '管理员在本站审核并记录进展。项目团队或施工方的分派仅为协调记录，不表示外部机构已经收到或完成工作。',
  },
  'zh-Hant': {
    copyKey: '僅複製金鑰', keyCopied: '金鑰已複製，請貼到追蹤頁的金鑰欄位。', manualTrack: '在新分頁開啟追蹤頁後，手動貼上私密金鑰；回饋編號已帶入。請先保留此回執頁，確認編號和金鑰都已儲存後再關閉。',
    'fb.submit': '提交並追蹤回饋', 'fb.submitting': '正在提交回饋…', 'fb.error.consent': '請同意將回饋傳送給本站管理員。',
    'fb.demoTitle': '提交須知', 'fb.demoText': '回饋將儲存在本站伺服器，供本站管理員審核。這裡不是政府或施工方的官方報事管道，請勿填寫敏感個人資料。', 'fb.consent': '我同意將這筆回饋傳送給本站管理員。*',
    'fb.step1': '回饋儲存至伺服器。', 'fb.step2': '保留回饋編號和私密查詢金鑰。', 'fb.step3': '在追蹤頁查看管理員記錄的進展。', 'fb.localTitle': '保管查詢金鑰', 'fb.localText': '憑編號和金鑰，無須登入即可在其他裝置查詢。任何同時持有兩者的人都能查看紀錄。請妥善保管，金鑰遺失後無法透過電子郵件找回。', 'fb.statusNote': '新回饋初始僅為「已提交」，只有管理員操作後才更新狀態，不承諾自動受理或答覆期限。',
    'tr.intro': '使用回饋編號和私密查詢金鑰，查看紀錄與處理進展。', 'tr.localTitle': '如何查詢新舊紀錄', 'tr.localText': '新回饋儲存在伺服器，可憑編號和金鑰跨裝置查詢。舊的瀏覽器本機回饋仍留在原瀏覽器和原網站網址，不會自動上傳；參考紀錄保持唯讀。',
    remote: '本站已收到', remoteReceipt: '已儲存至伺服器。只有管理員記錄操作後，狀態和回覆才會更新。', key: '私密查詢金鑰', keyHelp: '本瀏覽器會恢復已儲存的金鑰。其他裝置請貼上完整 64 位金鑰；舊本機紀錄和參考紀錄無需金鑰。', show: '顯示金鑰', hide: '隱藏金鑰', copy: '複製編號與金鑰', copied: '編號與金鑰已複製，請私下保存。', copyFallback: '無法自動複製，請手動選取並複製下方編號與金鑰。', receipt: '保留查詢資料', saved: '回饋已提交', savedText: '紀錄已儲存至伺服器，目前狀態為「已提交」。', storageNotice: '本瀏覽器無法儲存金鑰，請在離開或重新整理本頁前複製編號與金鑰。', openTrack: '查看已提交的回饋', privacy: '請勿公開分享金鑰，持有者可查看你的回饋。',
    loading: '正在查詢回饋…', refresh: '查詢最新進展', checkedAt: '最近查詢：{time}', publicReply: '管理員回覆', skipped: '無需此階段', history: '只有實際記錄的操作才顯示時間；諮詢答覆可不經過現場處理階段。', retry: '重試同一筆提交', retryNote: '暫時無法確認伺服器是否收到。本次提交內容已保持不變，可安全重試確認，不會另建重複紀錄。請保持本頁開啟，在結果確認前不要重新整理。',
    'error.keyRequired': '請輸入提交時儲存的私密查詢金鑰，僅憑編號無法查看伺服器紀錄。', 'error.keyInvalid': '請輸入完整的 64 位查詢金鑰。', 'error.notFound': '未找到與該編號和金鑰相符的可存取紀錄，請檢查兩項資料後重試。', 'error.network': '無法連接伺服器，請檢查網路後重試。', 'error.unavailable': '回饋服務暫時無法使用，請稍後重試。', 'error.validation': '請檢查標出的填寫項目後重新提交。', 'error.requestConflict': '已儲存的請求資料不一致，無法確認本次提交；原請求未被覆蓋。', 'error.rateLimited': '請求過於頻繁，請稍等片刻後重試。', 'error.csrf': '無法驗證本次請求，請保留文字後重新整理頁面重試。', 'error.crypto': '瀏覽器無法產生安全金鑰，請在 HTTPS 網站中使用新版瀏覽器。', roles: '管理員在本站審核並記錄進展。項目團隊或施工方的分派僅為協調紀錄，不表示外部機構已經收到或完成工作。',
  },
};

export function remoteText(key, vars = {}) {
  let value = remoteFeedbackStrings[locale()]?.[key] ?? remoteFeedbackStrings.en[key] ?? t(key, vars);
  for (const [name, replacement] of Object.entries(vars)) value = value.replaceAll(`{${name}}`, String(replacement));
  return value;
}

export function remoteError(code) {
  return remoteText(`error.${Object.hasOwn(remoteFeedbackStrings.en, `error.${code}`) ? code : 'unavailable'}`);
}
