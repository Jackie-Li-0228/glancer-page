# 搭塔子任务边界与 Glancer 对照

录像 `c5238846dac84fb5c04f41b7`，单头部相机，RoboDojo episode 102 的 16 步原文。以下均为原视频秒。逐帧边界按夹持物离开支撑面、或放置物落定并松爪的画面判定。第一步从 0.0 s 起，后续起点承接上一条逐帧终点。表内带范围的终点是估计值，相应 Δ 按估计值计算。逐帧标注在 e1 原标起点 24.6 s 截止。 [步骤与推进日志](../subtasks_full.json) · [逐帧标注](boundaries.json) · [复核截图](contact_sheet.jpg)

推进时刻取 `advancement.transitions[].t`，即触发推进的检查时刻，下一检查点切换当前步。各 Δ 为检查时刻减逐帧终点，负值为提前，正值为滞后。阈值列按每步原始 `p_complete_all` 独立取值，括号内为该检查点的分数和适用的 Δ。全记录列覆盖 0.0–42.0 s，包含尚未到该步时的高分。两个逐帧邻近列分别从逐帧起点开始、从逐帧终点开始顺序查找，包含各自起点，排除各自区间右端。前一列以该步终点为右端，s14 用 24.6 s。后一列以 24.6 s 为右端。检查间隔为 0.5 s，— 表示该区间未达阈或该比较缺少边界。 [完整检查点分数](../readings_full.jsonl)

| 步 | 子任务 | 逐帧起点 → 终点 | Glancer 推进 | 推进 Δ | p ≥ 0.8 全记录首次 | 从逐帧起点到终点前首次 p ≥ 0.8 | 从逐帧终点起首次 p ≥ 0.8 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| s01 | Picks up the first white wooden block. | 0.0 → 1.6 | 2.5 | +0.9 | 2.5（0.974） | — | 2.5（0.974，Δ +0.9） |
| s02 | Places the first white wooden block on the table. | 1.6 → 3.4（估计范围 3.2–3.6） | 3.0 | -0.4 | 0.0（0.998） | 2.0（0.835，Δ -1.4） | 3.5（0.967，Δ +0.1） |
| s03 | Picks up second white wooden block. | 3.4 → 5.0 | 5.5 | +0.5 | 2.5（0.967） | — | 5.5（0.947，Δ +0.5） |
| s04 | Places the second white wooden block on the table. | 5.0 → 6.7（估计范围 6.5–6.9） | 6.0 | -0.7 | 0.0（0.991） | 5.5（0.932，Δ -1.2） | 7.0（0.915，Δ +0.3） |
| s05 | Picks up the long wooden board with both arms. | 6.7 → 8.7 | 9.0 | +0.3 | 9.0（0.993） | — | 9.0（0.993，Δ +0.3） |
| s06 | Places the long wooden board on the white wooden blocks. | 8.7 → 10.1 | 10.5 | +0.4 | 0.0（0.991） | — | 10.5（0.989，Δ +0.4） |
| s07 | Picks up third white wooden block. | 10.1 → 12.0 | 12.5 | +0.5 | 2.0（0.940） | — | 12.5（0.893，Δ +0.5） |
| s08 | Places the third white wooden block on the long wooden board. | 12.0 → 14.2 | 13.0 | -1.2 | 0.0（0.990） | 12.0（0.963，Δ -2.2） | 14.5（0.998，Δ +0.3） |
| s09 | Picks up fourth white wooden block. | 14.2 → 15.7 | 15.5 | -0.2 | 2.0（0.915） | 15.5（0.818，Δ -0.2） | 16.0（0.982，Δ +0.3） |
| s10 | Places the fourth white wooden block on the long wooden board. | 15.7 → 17.8（估计范围 17.7–17.9） | 16.5 | -1.3 | 0.0（0.980） | 16.5（0.893，Δ -1.3） | 18.0（0.995，Δ +0.2） |
| s11 | Picks up the short wooden board with both arms. | 17.8 → 19.3 | 19.5 | +0.2 | 19.5（0.963） | — | 19.5（0.963，Δ +0.2） |
| s12 | Places the short wooden board on the white wooden blocks. | 19.3 → 21.0 | 21.0 | 0.0 | 0.0（0.990） | — | 21.0（0.988，Δ +0.0） |
| s13 | Picks up the brown wooden block. | 21.0 → 22.9 | 22.5 | -0.4 | 2.5（0.963） | 22.5（0.940，Δ -0.4） | 23.0（0.986，Δ +0.1） |
| s14 | Places the brown wooden block on the short wooden board. | 22.9 → 未完成（截至 24.6） | 23.5 | — | 0.0（0.990） | 23.5（0.980） | — |
| s15 | Picks up the green triangular block. | 未标注 | 24.0 | — | 5.5（0.967） | — | — |
| s16 | Places the green triangular block on the brown wooden block. | 未标注 | 24.5 | — | 0.0（0.995） | — | — |

s01 的人工终点为 1.6 s，Glancer 在 2.5 s 推进（Δ +0.9 s）。s02 的人工终点为 3.4 s，Glancer 在 3.0 s 推进（Δ -0.4 s）。s03 的人工终点为 5.0 s，Glancer 在 5.5 s 推进（Δ +0.5 s）。到 e1 前，画面可确认前 13 步完成，其中三步松爪时刻为区间估计。s14 截至 24.6 s 未见棕块在短板上落定并松爪。Glancer s14 在 23.5 s 推进、s15 在 24.0 s 推进、s16 在 24.5 s 推进。

**训练关系。** 沿用上一轮对 `MAIN-012000` 的冻结日志核查。该检查点用过部分 RoboDojo 数据训练，完成监督 52,291 题次、异常监督 50,192 题次，其中 `build_tower` 分别 3,572 和 852 题次。本录像的完成监督按冻结身份与日志未发现参加。异常监督实际参加 3 题次（e1 两次，e2 一次）。旧 JEV 回放未检出本录像，基座预训练暴露待核实。借用文字的示范 episode 102 单独核查为 44 题次。 [上一轮报告](../REPORT.md) · [训练核查](../run/training_audit.json)
