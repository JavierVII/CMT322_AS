(() => {
  'use strict';
  const locales = ['en', 'ms', 'zh-Hans', 'zh-Hant'];
  const messages = {
    previewNotice:['Interface preview · Authentication is not connected · Do not enter a real password','Pratonton antara muka · Pengesahan belum disambungkan · Jangan masukkan kata laluan sebenar','界面预览 · 尚未连接认证服务 · 请勿输入真实密码','介面預覽 · 尚未連接認證服務 · 請勿輸入真實密碼'],
    returnSite:['Back to the website','Kembali ke laman web','返回网站','返回網站'],
    storyOne:['A city connected.','Bandar yang terhubung.','连接城市，','連接城市，'], storyTwo:['A place for your voice.','Ruang untuk suara anda.','也连接每一个你。','也連接每一個你。'],
    storyText:['Your places, your feedback and the replies that follow. All in one place.','Tempat pilihan, maklum balas dan respons susulan anda. Semuanya di satu tempat.','把关心的地点、提交的反馈与后续回应，放在同一个地方。','把關心的地點、提交的回饋與後續回應，放在同一個地方。'],
    storyFoot:['Connecting voices along the Mutiara Line.','Menghubungkan suara sepanjang Laluan Mutiara.','沿着珍珠线，让社区的声音被听见。','沿著珍珠線，讓社區的聲音被聽見。'],
    previewScreens:['Preview screens','Paparan pratonton','预览界面','預覽介面'],login:['Sign in','Log masuk','登录','登入'],register:['Register','Daftar','注册','註冊'],verification:['Verify email','Sahkan e-mel','邮箱验证','郵箱驗證'],profile:['Your profile','Profil anda','个人资料','個人資料'],
    welcome:['Welcome back.','Selamat kembali.','欢迎回来。','歡迎回來。'],loginIntro:['Sign in to keep your feedback and its latest replies together.','Log masuk untuk melihat maklum balas anda dan respons terkini di satu tempat.','登录后，在你的账户中查看反馈与最新回应。','登入後，在你的帳戶中查看回饋與最新回應。'],
    google:['Continue with Google','Teruskan dengan Google','使用 Google 继续','使用 Google 繼續'],emailAlternative:['or use your email','atau gunakan e-mel','或使用邮箱','或使用郵箱'],email:['Email address','Alamat e-mel','邮箱地址','郵箱地址'],password:['Password','Kata laluan','密码','密碼'],forgot:['Forgot password?','Lupa kata laluan?','忘记密码？','忘記密碼？'],
    previewPassword:['No real password needed for this preview','Tidak perlu kata laluan sebenar','预览无需填写真实密码','預覽無需填寫真實密碼'],noAccount:['New to MutiaLine Hub?','Baharu di MutiaLine Hub?','还没有账户？','還沒有帳戶？'],createAccount:['Create an account','Cipta akaun','创建账户','建立帳戶'],
    createTitle:['Your connection starts here.','Hubungan anda bermula di sini.','从这里，加入。','從這裡，加入。'],registerIntro:['Create an account to keep your feedback connected to every follow-up.','Cipta akaun untuk menghubungkan maklum balas anda dengan setiap respons susulan.','创建一个账户，让反馈与后续回应始终相连。','建立一個帳戶，讓回饋與後續回應始終相連。'],setPassword:['Create a password','Cipta kata laluan','设置密码','設定密碼'],passwordHelp:['Choose a long, unique password. The connected authentication service will enforce the final password policy.','Pilih kata laluan yang panjang dan unik. Dasar akhir akan dikuatkuasakan oleh perkhidmatan pengesahan yang disambungkan.','使用较长、独立的密码。正式密码规则由接入的认证服务统一执行。','使用較長、獨立的密碼。正式密碼規則由接入的認證服務統一執行。'],
    consentText:['I have read and agree to the account and privacy terms.','Saya telah membaca dan bersetuju dengan terma akaun dan privasi.','我已阅读并同意账户使用与隐私说明。','我已閱讀並同意帳戶使用與隱私說明。'],readNotes:['Read the notes','Baca penerangan','查看说明','查看說明'],haveAccount:['Already have an account?','Sudah mempunyai akaun?','已有账户？','已有帳戶？'],editEmail:['Change email','Tukar e-mel','修改邮箱','修改郵箱'],
    verifyTitle:['Make it your email.','Sahkan e-mel anda.','确认这是你的邮箱。','確認這是你的郵箱。'],verifyIntro:['Once connected, a one-time code will arrive in your inbox.','Setelah disambungkan, kod sekali guna akan dihantar ke peti masuk anda.','正式接入后，你将在邮箱中收到一次性验证码。','正式接入後，你將在郵箱中收到一次性驗證碼。'],sampleAddress:['Preview address','Alamat pratonton','预览地址','預覽地址'],code:['One-time code','Kod sekali guna','一次性验证码','一次性驗證碼'],codeHelp:['Paste the full code in one go. This preview sends no email and does not verify what you type.','Tampal seluruh kod sekaligus. Pratonton ini tidak menghantar e-mel atau mengesahkan input anda.','支持直接粘贴完整验证码。此预览未发送邮件，也不会验证输入。','支援直接貼上完整驗證碼。此預覽未發送郵件，也不會驗證輸入。'],verifyContinue:['Verify and continue','Sahkan dan teruskan','验证并继续','驗證並繼續'],noCode:['No code in your inbox?','Belum menerima kod?','没有收到验证码？','沒有收到驗證碼？'],resend:['Resend code','Hantar semula kod','重新发送','重新發送'],codeNote:['Email verification does not move feedback into review.','Pengesahan e-mel tidak mengubah status maklum balas kepada sedang disemak.','验证码只用于验证邮箱，不会让反馈自动进入处理状态。','驗證碼只用於驗證郵箱，不會讓回饋自動進入處理狀態。'],
    profileTitle:['A little about you.','Sedikit tentang anda.','让我们认识你。','讓我們認識你。'],profileIntro:['Choose the connections that fit you. Everyone uses the same public pages, and you can change these later.','Pilih hubungan yang sesuai. Semua orang menggunakan halaman awam yang sama, dan pilihan ini boleh diubah kemudian.','选择与你有关的身份。你仍使用同一个公众界面，之后也可以修改。','選擇與你有關的身分。你仍使用同一個公眾介面，之後也可以修改。'],displayName:['What should we call you?','Bagaimana kami memanggil anda?','如何称呼你','如何稱呼你'],namePlaceholder:['Display name','Nama paparan','显示名称','顯示名稱'],relationship:['Your connection to the project','Hubungan anda dengan projek','你与这个项目的关系','你與這個項目的關係'],multiple:['Choose more than one','Boleh pilih lebih satu','可多选','可多選'],resident:['Nearby resident','Penduduk berdekatan','附近居民','附近居民'],commuter:['Commuter / visitor','Pengguna / pengunjung','通勤者／访客','通勤者／訪客'],business:['Business / customer','Peniaga / pelanggan','沿线商家／顾客','沿線商家／顧客'],project:['Government / project team','Kerajaan / pasukan projek','政府／项目相关人员','政府／項目相關人員'],contractor:['Contractor / site team','Kontraktor / pasukan tapak','承包商／施工人员','承包商／施工人員'],other:['Other','Lain-lain','其他','其他'],selfReported:['These are self-declared connections, not verified affiliations. They do not grant administrator access.','Pilihan ini diisytiharkan sendiri, bukan pengesahan organisasi. Ia tidak memberikan akses pentadbir.','身份由你自行选择，不代表机构认证，也不会授予管理员权限。','身分由你自行選擇，不代表機構認證，也不會授予管理員權限。'],saveProfile:['Save your profile','Simpan profil','保存个人资料','儲存個人資料'],profileNote:['No identity number or home address is requested. This preview does not save any profile details.','Nombor pengenalan atau alamat rumah tidak diminta. Pratonton ini tidak menyimpan butiran profil.','不收集身份证号码或家庭住址。此预览不会保存任何资料。','不收集身分證號碼或家庭住址。此預覽不會儲存任何資料。'],
    browseNote:['Announcements, maps and businesses stay open to everyone. You can still submit feedback without an account.','Pengumuman, peta dan direktori perniagaan terbuka kepada semua. Anda masih boleh menghantar maklum balas tanpa akaun.','公告、地图和商家信息无需登录。你也可以继续匿名提交反馈。','公告、地圖和商家資訊無需登入。你也可以繼續匿名提交回饋。'],footerText:['Account interface preview · Image sources in the website notes','Pratonton antara muka akaun · Sumber imej dalam penerangan laman web','账户界面设计预览 · 图片来源见本站资料说明','帳戶介面設計預覽 · 圖片來源見本站資料說明'],imageSources:['Image sources','Sumber imej','图片来源','圖片來源'],
    googleMessage:['Google sign-in needs a configured authentication provider and OAuth credentials. No sign-in request has been sent.','Log masuk Google memerlukan penyedia pengesahan dan bukti kelayakan OAuth. Tiada permintaan log masuk dihantar.','Google 登录需要配置认证服务及 OAuth 凭据。此预览没有发起登录请求。','Google 登入需要設定認證服務及 OAuth 憑證。此預覽沒有發起登入請求。'],resetMessage:['Password recovery will appear here after the authentication provider is connected. No reset email has been sent.','Pemulihan kata laluan akan tersedia selepas penyedia pengesahan disambungkan. Tiada e-mel penetapan semula dihantar.','接入认证服务后，此处进入密码找回流程。当前没有发送重置邮件。','接入認證服務後，此處進入密碼找回流程。目前沒有發送重設郵件。'],privacyMessage:['Preview only: nothing you enter is sent or stored. The final account terms will explain the actual provider, storage, account deletion and feedback ownership.','Pratonton sahaja: input tidak dihantar atau disimpan. Terma akhir akan menerangkan penyedia, penyimpanan, pemadaman akaun dan pemilikan maklum balas.','仅为界面预览：输入不会发送或保存。正式账户说明需要按实际认证服务、资料存储、删除方式及反馈关联规则补全。','僅為介面預覽：輸入不會發送或儲存。正式帳戶說明需要按實際認證服務、資料儲存、刪除方式及回饋關聯規則補全。'],loginMessage:['This previews the sign-in action only. No account has been authenticated, and no administrator access has been granted.','Ini hanya pratonton tindakan log masuk. Tiada akaun disahkan dan tiada akses pentadbir diberikan.','这是登录操作的界面预览。没有验证账户，也没有授予任何管理员权限。','這是登入操作的介面預覽。沒有驗證帳戶，也沒有授予任何管理員權限。'],registerMessage:['Showing the email-verification screen. No account was created and no email was sent.','Paparan pengesahan e-mel. Tiada akaun dicipta atau e-mel dihantar.','正在预览邮箱验证界面，尚未创建账户，也没有发送邮件。','正在預覽郵箱驗證介面，尚未建立帳戶，也沒有發送郵件。'],verifyMessage:['Showing the profile screen only. No code or email address has been verified.','Paparan profil sahaja. Tiada kod atau alamat e-mel telah disahkan.','正在预览资料补全界面，没有验证任何验证码或邮箱地址。','正在預覽資料補全介面，沒有驗證任何驗證碼或郵箱地址。'],resendMessage:['No email is sent in this preview. Resend limits and delivery status will come from the authentication service.','Tiada e-mel dihantar dalam pratonton. Had penghantaran semula dan status akan datang daripada perkhidmatan pengesahan.','此预览不会发送邮件。重发限制及实际投递状态将由认证服务提供。','此預覽不會發送郵件。重發限制及實際投遞狀態將由認證服務提供。'],savedMessage:['Profile layout preview complete. Nothing has been saved, and no account has been created.','Pratonton susun atur profil selesai. Tiada data disimpan atau akaun dicipta.','个人资料布局预览完成。没有保存资料，也没有创建账户。','個人資料版面預覽完成。沒有儲存資料，也沒有建立帳戶。'],showPassword:['Show password','Tunjukkan kata laluan','显示密码','顯示密碼'],hidePassword:['Hide password','Sembunyikan kata laluan','隐藏密码','隱藏密碼']
  };
  let locale = 'zh-Hans';
  let currentScreen = 'login';
  let messageKey = null;
  const t = key => messages[key]?.[locales.indexOf(locale)] ?? key;
  const status = document.getElementById('preview-message');
  function renderLanguage() {
    document.documentElement.lang = locale;
    document.title = `${t('previewScreens')} · MutiaLine Hub`;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-placeholder]').forEach(el => { el.placeholder = t(el.dataset.placeholder); });
    document.querySelectorAll('[data-locale]').forEach(el => { el.setAttribute('aria-pressed', String(el.dataset.locale === locale)); });
    document.querySelectorAll('[data-toggle]').forEach(el => { el.setAttribute('aria-label', t(document.getElementById(el.dataset.toggle).type === 'password' ? 'showPassword' : 'hidePassword')); });
    document.querySelector('.preview-steps').setAttribute('aria-label', t('previewScreens'));
    if (messageKey) status.textContent = t(messageKey);
  }
  function showMessage(key) { messageKey = key; status.textContent = t(key); status.hidden = false; }
  function switchScreen(name, announcement = null) {
    if (!['login', 'register', 'verify', 'profile'].includes(name)) return;
    currentScreen = name;
    document.querySelectorAll('.auth-screen').forEach(el => { const active = el.id === `screen-${name}`; el.hidden = !active; el.classList.toggle('is-entering', active); });
    document.querySelectorAll('.preview-steps [data-go]').forEach(el => { if (el.dataset.go === name) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current'); });
    status.hidden = true; messageKey = null;
    if (announcement) showMessage(announcement);
    document.querySelector(`#screen-${name} h1`).focus({ preventScroll: true });
  }
  document.addEventListener('click', event => {
    const localeButton = event.target.closest('[data-locale]');
    if (localeButton) { locale = localeButton.dataset.locale; renderLanguage(); return; }
    const step = event.target.closest('[data-go]');
    if (step) { switchScreen(step.dataset.go); return; }
    const reveal = event.target.closest('[data-toggle]');
    if (reveal) { const input = document.getElementById(reveal.dataset.toggle); input.type = input.type === 'password' ? 'text' : 'password'; reveal.setAttribute('aria-label', t(input.type === 'password' ? 'showPassword' : 'hidePassword')); return; }
    const action = event.target.closest('[data-action]');
    if (action) showMessage({ google:'googleMessage', reset:'resetMessage', privacy:'privacyMessage', resend:'resendMessage' }[action.dataset.action]);
  });
  document.querySelectorAll('form').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault();
    if (form.id === 'login-form') showMessage('loginMessage');
    if (form.id === 'register-form') switchScreen('verify', 'registerMessage');
    if (form.id === 'verify-form') switchScreen('profile', 'verifyMessage');
    if (form.id === 'profile-form') showMessage('savedMessage');
  }));
  // This standalone design preview makes no network requests and uses no persistent storage.
  // Inputs remain in their existing DOM nodes during language changes; no account is created.
  window.addEventListener('pagehide', () => { document.querySelectorAll('form').forEach(form => form.reset()); });
  renderLanguage();
})();
