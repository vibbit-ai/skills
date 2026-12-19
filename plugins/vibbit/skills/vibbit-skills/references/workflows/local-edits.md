# 多版本广告、切片和字幕处理

下列命令在 Skill 根目录执行，输入和输出放在用户的私有工作目录，用真实绝对路径替换示例文件名。使用 Node.js 18+。脚本只处理本地文件。若宿主没有本地工具，按相同规则交付可核对的方案或文本，并说明未执行的文件步骤。

## 一张商品图换多个开头

复制 [variants.json](../../examples/variants.json)。用已核实的商品图、卖点证据和共享脚本固定商品与主要镜头，仅调整每版开头。每个版本使用独立 id，保留 revision 与 state。只要开头文案时直接交稿。

~~~sh
node scripts/variants.js --input variants.json ads-new
~~~

读 index.json。仅对 new 且已获授权的版本准备 seedance 请求，其他状态先查记录。逐版核对包装文字、画幅和开头差异，分别交付视频或失败原因。

## 把长访谈剪成高光

按[切片示例](../../examples/cuts.json)填入真实地址、实测时长、宽高、选段起止秒和理由。如有字幕，保留原始时码。先核对句子是否完整、重要语境是否保留，检查每段字幕裁剪和归零后的时间。

~~~sh
node scripts/cut-clips.js --input cuts.json clips-new
~~~

每个 clip 文件是一次 compose 的业务参数。仅要时间点时交时间表。要成片时按授权数量提交并逐条核对回执。

## SRT 校验、合并与压制

~~~sh
node scripts/check-subtitles.js original.srt translated.srt
node scripts/captions.js merge --source original.srt --translation translated.srt --out bilingual.srt
node scripts/captions.js compose --source bilingual.srt --base video.json --out captioned.json
~~~

先查序号、时间轴和漏译。时间轴不匹配时先修订，保留专名等确实无需翻译的内容。只要双语文件时交付合并后的 SRT。要压制才做第三步。按[合成样例](../../examples/compose.json)填实际视频 URL、时长、画幅和一个已启用的非滚动字幕样式。确认源片从零开始且没有裁切，核对末条字幕不超时。检查结果中的换行、遮挡和音画同步。

## 复用上一次视频设置

~~~sh
node scripts/video-settings.js --input status.json
~~~

先用 get_task_status 查原任务。输入完整 MCP 文本回执或解码后的业务数据。仅接受已完成且有视频地址的 Seedance 任务。只报告 recorded 和 references 中确实存在的字段。缺失的提示词、参考地址或模型回查用户保留的原请求，不从画面猜测。自动时长 -1 不代表实测时长。查询参数不能触发重做。

## 提交前检查

~~~sh
node scripts/prepare-task.js compose --input captioned.json --out args.json
~~~

开头变体将 compose 换成 seedance。视频翻译用 translate_video，素材库视频可额外传 `--dimensions sizes.json`，内容例如 `{"123":{"width":1920,"height":1080}}`。宽高来自素材详情。字幕开启时按[翻译规则](../api/translate_video.md)逐条选择包装，用户已选模板时保留，关闭字幕时跳过。检查返回的 selections 和回退提示。

只在用户要求实际生产时按[提交规则](../api/extended-operations.md)用输出参数调用一次指定工具。生成前核对授权数量和可能的积分消耗。参数文件与任务回执分开保存。已知任务号始终查询原任务。
