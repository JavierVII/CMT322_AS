# 账户界面预览检查

2026-10-23，独立本地预览，不代表正式账户系统已接入或发布。

- 内置浏览器检查登录／注册／邮箱验证／个人资料 × en、ms、zh-Hans、zh-Hant × 375、768、1280px，共 48 个布局状态，未发现文档横向溢出或可见表单控件越界。数据见 layout-checks.json。
- 切换语言保留 stakeholder 勾选，实际 DOM 与可见界面均已确认。
- Google 按钮显示尚未配置的真实说明，没有发起登录、发送邮件或假定成功。
- 独立截图审查发现图片标注被切口覆盖、注册 Google 图标与登录不同，已修正；复核两项均 resolved。
- 最新修正截图为 preview-register-desktop.png 和 preview-register-mobile.png。早期 preview-desktop.png／preview-mobile.png 记录修正前版本，不能代替最新状态。
- 预览 JS 语法通过；输入仅留在当前 DOM，不使用网络请求或浏览器持久存储。
- 首次 fullPage 截图工具产生异常布局，与 DOM 尺寸不符；最终仅采用有效视窗截图。没有将错误截图作为视觉通过依据。
- 自动设计检测器在本机不可用，使用源码与截图人工核查。

未验证：真实注册、验证码投递、Google 回调、权限与数据库、生产部署、独立 Chrome／Edge／Firefox、实体手机、读屏及母语审校。这些属于正式接入后的验收。
