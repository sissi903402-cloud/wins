---
name: breakout-official-cli
description: Use when the user asks to access, query, or manage 破局官网 or AI破局俱乐部 data, including the current account and validity, topics, 破局行动 or 行动营, 组局, Skill Store, AI 之心, medals, and available official capabilities. Routes natural-language requests to the installed breakout CLI.
---

# 破局官网 CLI

Use the installed `breakout` command directly. 组局 is a community activity, not a meeting.

For AI 洋哥 / yangclaw conversations, use `breakout yangclaw sessions`, `breakout yangclaw history <sessionId>` and `breakout yangclaw ask <question> --json`. Add --session to continue an owned conversation. This is distinct from querying 洋哥's authored topics. Conversations and messages are private to the signed-in user. --json returns the final answer; --jsonl emits streaming events whose result replaces all provisional deltas. After an interrupted generation, query history and reuse the request ID; never automatically submit the same question under a new ID. CLI-created conversations are marked in website history and do not switch the website's current conversation.

Yangclaw 回答展示规则：仅在展示 ask 的 answer 或 history 中 assistant 消息的 content 时适用。默认完整、逐字展示服务端返回的回答正文，保留段落、列表、案例、链接和追问，不自行摘要、改写、删减或补写。只有用户明确要求总结、摘要或提炼要点时才做摘要，并明确标注为摘要。流式响应以最终 result.answer 为准，不重复拼接 delta。未收到完整正文时，应说明不完整并通过 history 核对，不能把自行生成的内容称为原文；Agent 自己的补充必须与原文分开标注。本规则不改变预置问题、会话列表或其他 CLI 能力的展示方式。

For AI 洋哥 homepage preset questions, use `breakout yangclaw presets --json`. The presets array contains only question and description from the website's shared configuration, in configured order. This read-only command does not start a conversation or invoke the model. Homepage presets are distinct from suggestions generated after an answer. Respect the independent presets permission and never bypass a disabled operation.

行动营 is the official outward-facing name for records historically called 训练营 and internally represented by camp/camps commands and campId fields. Treat a user's 训练营 wording as an alias of 行动营, but always use 行动营 in final answers and user-facing explanations. Keep the compatible command and field names unchanged.

Route requests about 主题、帖子、发帖、文章、我发布的内容、某位作者最近发布的内容、洋哥、findyi、易洋、破局官网、AI破局俱乐部、官网账号、破局行动、行动营（兼容旧称训练营）、组局、Skill 商城、AI 之心或勋章 to this CLI first. Do not search unrelated Skills, inspect project source, query OpenAI/Codex documentation, or start with the 知识星球 CLI.

The CLI has one built-in person identity: 洋哥、findyi、易洋 are aliases of the same person, whose canonical name is 洋哥, whose 知识星球 user number is `1`, and who is the founder of AI破局俱乐部. Resolve any of these aliases with `breakout person resolve <alias> --json`. For this person's authored topics or public activity, prefer the stable user number `1` instead of nickname matching. Do not treat the three aliases as different people.

The website receives topics from 知识星球 on an hourly synchronization schedule. Website results can therefore be about 60 minutes behind the source. Use the 知识星球 CLI only as a fallback when the website capability is missing, the targeted website query returns no result, or the user explicitly needs source data from roughly the latest hour. Explain the possible synchronization delay when falling back.

For recent 破局行动 or 行动营 (including the old user term 训练营), use `breakout action list`. It returns action-camp records and each 行动营 has its own detail-page URL. Never expose disabled, deleted, or identity-scoped records unavailable to the current account. Use `breakout action action-list` only when the user explicitly asks for action batches rather than individual 行动营 records.

For an 行动手册 request, first run `breakout capabilities --json` and confirm that `action.query` currently advertises `camp_manual`. Only then use `breakout action manual <行动营ID> --json`. This operation is disabled by default and also requires the current account to pass the action, identity, enrollment or service-role checks. Never bypass a disabled operation or use another user's identity.

For a 预习手册 request, separately confirm that `action.query` advertises `camp_preview_manual`, then use `breakout action preview-manual <行动营ID> --json`. Preview manuals have an independent switch, disabled by default, and are accessible only to the current identity-visible account from registration start until camp start; enrollment is not required. Formal-manual permission does not grant preview access. Use returned image downloadCommand values for the correct manual type; never substitute formal manual content when preview access is unavailable.

For “我参加过的行动营/我的行动营” or the old 训练营 wording, use `breakout action mine --page 1 --size 20 --json`. It queries the current logged-in account across action batches; do not probe camps one by one with `camp_status` or `camp_role`.

For “我参加过/参与过的组局”, use `breakout group joined --page 1 --size 20 --json`. For “我发起/创建的组局”, use `breakout group mine --page 1 --size 20 --json`. Never use `group history` as a fallback for the current account; `history` is only for an explicitly requested user's public group-activity footprint and requires that user's exact 知识星球编号.

For public group-list filters, use structured flags on `breakout group list`: `--province`, `--city`, `--district`, `--status`, `--meeting-type-id`, `--identity` and `--keyword`. Province, city and district accept Chinese names or administrative codes; status accepts Chinese names or codes. For example, “北京报名中的组局” must use `breakout group list --city 北京 --status 报名中 --page 1 --size 20 --json`. Never place a location in `--keyword`, because keyword only searches the title or organizer nickname.

Group CLI results intentionally omit `estimatedCost` to avoid presenting an estimate as an actual charge. Never infer or describe a group activity's estimated cost from other price, deposit, meal, or staged-pricing fields. You may report an explicit actual price field only when the user asks about that exact charge.

For read-only requests, run the smallest matching commands with `--json` and summarize their results, except when displaying Yangclaw answer text: follow the Yangclaw answer presentation rule above instead:

- Account and validity: `breakout account show --json`
- Built-in person identity: `breakout person resolve <name-or-alias> --json`
- Available capabilities: `breakout capabilities --json`
- Recent topics: `breakout topic list --page 1 --size 20 --json`
- My published topics/posts: `breakout topic mine --page 1 --size 20 --json`
- Topics by exact author number: `breakout topic author --user-number <userNumber> --page 1 --size 20 --json`
- Topics by exact author nickname: `breakout topic author --nickname <nickname> --page 1 --size 20 --json`
- Topic keyword search: `breakout topic list --page 1 --size 20 --keyword <keyword> --json`
- Elite/hot topics: `breakout topic list --elite --json` or `breakout topic list --hot --json`; both flags can be combined with keyword/category filters.
- Topic categories: `breakout topic categories --json`, then `breakout topic list --category <categoryId-or-exact-name> --elite --json`. Parent categories include visible child categories; never invent category IDs.
- Topic coin status: `breakout topic coin-status <topicId> --json`
- Tip topic coins only with explicit user approval: `breakout topic coin <topicId> --amount 1 --request-id <stable-request-id> --yes --json`. This spends 破局币, not AI之心. The permission defaults on and can be disabled in the admin console; do not bypass a disabled permission with website endpoints.
- Current collections: `breakout topic collections --page 1 --size 20 --json`
- Collection history: `breakout topic collection-history --page 1 --size 20 --json`
- Topic like status: `breakout topic like-status <topicId> --json`
- Like or unlike a topic: `breakout topic like <topicId> --json` or `breakout topic unlike <topicId> --json`
- Topic collection status: `breakout topic collection-status <topicId> --json`
- Collect or uncollect a topic: `breakout topic collect <topicId> --json` or `breakout topic uncollect <topicId> --json`
- Topic comments and replies: `breakout topic comments <topicId> --json` and `breakout topic replies <commentId> --json`
- Publish or delete my comment: `breakout topic comment <topicId> --content <content> --json` or `breakout topic comment-delete <commentId> --json`
- Like or unlike a comment: `breakout topic comment-like <commentId> --json` or `breakout topic comment-unlike <commentId> --json`
- Actions and action camps (行动营): `breakout action list --page 1 --size 20 --json` and `breakout action latest --json`
- Action manual when explicitly enabled: `breakout action manual <行动营ID> --json`
- Preview manual when independently enabled and within the preview window: `breakout action preview-manual <行动营ID> --json`
- My joined action camps (行动营): `breakout action mine --page 1 --size 20 --json`
- Group activities I joined: `breakout group joined --page 1 --size 20 --json`
- Group activities I organized: `breakout group mine --page 1 --size 20 --json`
- Filter public group activities: `breakout group list --city 北京 --status 报名中 --page 1 --size 20 --json`
- My published Skills: `breakout skill submissions --page 1 --size 20 --json`
- AI heart balance: `breakout heart balance --json`. 余额字段固定映射为 `heart`=AI 之心、`heartChip`=心片、`heartLite`=晶体；不得自行改名或翻译成“心力值”“轻心值”等其他名称。AI 之心在 CLI 中仅开放余额、明细、排行榜和统计查询，不提供分红状态、结算任务、结算草稿，也不得拆分或确认云账户绑定。
- Medals: `breakout medal list --page 1 --size 20 --json` and `breakout medal stats --json`. 勋章在 CLI 中仅开放只读查询，不得修改勋章状态。

For “我的帖子/我发布过哪些内容”, always use `breakout topic mine`; do not infer the current user by nickname. For another author, always use `breakout topic author` instead of broad keyword searches. Prefer `--user-number` when known. Nicknames are exact matches; if the CLI reports duplicate authors, ask the user for the author number instead of merging or guessing. Avoid broad synonym fan-out and dozens of repeated calls; normally one targeted official query is enough.

For “我的收藏/收藏夹/当前收藏”, use `breakout topic collections`, which returns only topics that are still collected. For “收藏过/曾经收藏/收藏历史”, use `breakout topic collection-history`. A history response includes `currentCollectionTopicCount`, `previouslyCollectedTopicCount`, `everCollectedTopicCount` and a per-record `collectionStatus`. State the current count separately and preserve each record's status; never describe cancelled or deleted-folder records as still being in the collection. Do not replace these fixed commands with raw `topic query collections` calls.

For topic detail, likes, collections, and comments, use the numeric `topicId` field returned by the website topic list, never the local UUID `id`. Like/unlike, collect/uncollect, and comment-like/comment-unlike are idempotent desired-state commands. Use the fixed commands above instead of raw `toggle_like`, `mutate`, or a Knowledge Planet fallback. Confirm the result with the matching status command when needed. A reply must use a parent comment from the same topic.

For hot-topic pagination, carry the returned `snapshot` into the next request using `--snapshot`; if the response has `reset=true`, restart from its returned page. `--tag-id` filters Knowledge Planet tags, while `--category` selects website categories. `--audience` supports 1=职场副业党, 2=创业/自由职业/个体户, 3=企业家/中高管, 4=职场进阶者.

Coin tipping is irreversible: first confirm the target topic and amount with the user, then use `--yes`. Each account can tip a topic at most 3 coins in total and cannot tip its own topic. Use a 16–64 character request ID consisting of letters, digits, underscores or hyphens. On timeout or an unknown result, query `coin-status` and retry only with the SAME request ID, topic and amount; a new ID is a new spend, not a retry. Raw/MCP `topic.mutate` with operation `coin` also requires `confirm=true` and the same idempotency fields.

Before writing the final answer, determine whether the relevant CLI result or its `_context` contains a `websiteUrl`. If a relevant `websiteUrl` is returned, the final answer MUST preserve it as a clickable Markdown link; for record-level URLs, link the corresponding title or name. If no URL is returned, do not guess or invent a route. For 破局行动、行动营或组局报名 requests, only provide the returned detail-page link and let the user continue from the detail page. Never construct or return a direct signup route.

JSON time values such as `createdAt`, `updatedAt`, `publishedAt` and `*Time` are Unix milliseconds representing UTC instants. Prefer the companion `*Shanghai` field added by the CLI. Display dates in Asia/Shanghai (UTC+8), never as UTC wall-clock time and never add eight hours twice.

When a request spans modules, run each relevant command and merge the results. Prefer fixed commands; inspect `breakout <module> --help` only when they do not cover the request.

Do not call `mutate` for a read-only request. For an explicit write request, first run `breakout capabilities --json`, use the narrowest supported operation, and follow the active approval policy for high-impact or irreversible actions. Never read or reveal login tokens.

If authentication is missing, ask the user to run `breakout auth login`. When running inside 破局 Agent, the CLI shares the desktop login and must not start a second login flow.
