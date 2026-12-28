# TTS 多角色音频生成器 v2.0.12

## 修复

- **云引擎截断音频不再被永久缓存**：Azure / Google 等一次性 REST 引擎补齐合成完整性校验——传输层比对 `Content-Length` 与实际收到字节数，内容层用文本时长下限交叉验证解码音频时长，截断片段会触发重试而不是落盘缓存。此前只有 Edge 流式路径具备该校验。
- **Windows 签名证书密码改用仓库 Secret**：证书密码不再硬编码在仓库中，CI 通过 `WIN_CODESIGN_PASSWORD` 注入；本地未配置时降级为未签名构建，不阻塞开发。

## 工程

- 文档与实际结构对齐：`audioProcessor/` 目录、3 平台 CI 作业、15 个发布附件。
- 新增完整性校验单测（`tests/integrity.test.ts`）。

---

完整更新日志见 [UPGRADE_CN.md](https://gitcode.com/pollybird/tts_multivoice_audio_generator/blob/main/UPGRADE_CN.md)。
