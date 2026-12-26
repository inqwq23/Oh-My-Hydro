# 邮箱域名注册白名单

插件适用于 Hydro 的普通邮箱注册。提交邮箱和使用注册码创建账号时都会校验邮箱域名，后者以注册码绑定的邮箱为准。

在插件目录的 `config.json` 中填写允许注册的域名，即邮箱地址中 `@` 后的部分。

```json
{
    "whitelist": ["example.com", "students.example.org"]
}
```

域名按完整名称匹配，忽略大小写和首尾空格。子域名需单独列出。空名单、配置文件缺失或格式错误会拒绝普通邮箱注册。每次修改配置后重启 Hydro。

在 Hydro 仓库根目录执行以下命令启用插件，然后重启 Hydro。

```bash
yarn hydrooj addon add "$PWD/usraddons/registration-email-whitelist"
```

需要确认注册者持有该邮箱时，请在 Hydro 中配置 SMTP 并开启 `smtp.verify` 邮箱验证。
