# 首页双卡片及账户入口检查 · 2026-10-24

本轮范围：首页工程半宽卡片、悬停/焦点展开、右侧社区服务卡片；新增明确登录与注册链接。未修改认证或反馈服务端业务。

## 实际执行

- 内置浏览器在1280、768、375px与en、ms、zh-Hans、zh-Hant共12种组合检查：桌面等宽双列、窄屏堆叠，无横向溢出，六服务链接完整，四语重绘保留展开状态。记录见layout-checks.json。
- 鼠标原生指针进入/离开工程卡片，确认展开/收起；原生Tab、Shift+Tab、Enter、Escape检查可见焦点及隐藏详情inert。工具没有hover方法，使用原生拖动移动鼠标触发pointerenter，清除文本选择后检查pointerleave。
- 点击“了解工程”到project.html?source=demo；demo与official模式下工程、六服务及账户链接参数均保留。
- 375px四语下登录/注册均完整显示，马来文不挤占语言按钮；注册URL含mode=register与当前returnTo/source。
- 本地预览原来对/login返回404，已为现有已知页面增加无扩展名路由；修改后成功打开页面。本地静态服务器无认证API，因会话检查失败显示服务不可用，不能以此认定注册表单或真实认证通过。公网页面另行检查。
- node --check assets/js/home.js、assets/js/account-nav.js通过。node --test tests/navigation-context.test.mjs：4/4通过。
- 独立只读代码复核未发现阻塞；修正工程链接焦点描边可能被overflow裁切的问题。

## 未验证

本轮未重新执行真实邮件注册、Google OAuth、反馈写入或管理员处理；未执行独立Chrome/Edge/Firefox及实体手机触控测试。手机为内置浏览器375px视口检查，不能表述成实体设备验收。

公网版本和上线后抽检在DEPLOYMENT.md记录；本文件本身不表示已经发布。
