# 创建可复用数字人

先区分三类需求。用户只想看数字人时，读[现有形象](../../resources/digital-humans.md)并展示真实候选。用既有形象打开口播编辑页时，按[口播会话](../../api/extended-operations.md)返回 session_url。已有音频要出片时走[数字人视频](../../api/digital_human_video.md)。

仅在明确要求建立可复用分身时创建。核实形象与声音授权、名称和可访问的 MP4，先查询同名记录以避免重复创建。按[创建参数](../../api/extended-operations.md)使用 `submit_task_data` 提交一次 `DIGITAL_HUMAN_CREATE`。选择已有音色时核对来源和 ID，未选择时省略。保存原任务和幂等键。

用 `get_task_status` 查询原任务。等待审核期间保留进度，可独立整理定稿或分镜。完成后用结果里的 digital_human_id 对照当前工作空间的形象列表，检查名称和封面。未查到时说明当前状态，保留回执待查。不能把未通过审核的形象当成可用资源，也不能改用其他人或自动重新提交。只有用户同时要求口播时才继续制作。
