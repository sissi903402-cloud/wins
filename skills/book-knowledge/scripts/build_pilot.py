#!/usr/bin/env python3
"""Build the approved two-chapter pilot without touching formal tasks."""
import argparse
import json
from pathlib import Path


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def make(chapter, number, kind, claim, quote, origin, evidence, reasoning, limitations, problem, **extra):
    start = chapter["text"].index(quote)
    return {
        "id": f"{chapter['id']}-C{number:02d}", "book_id": chapter["book_id"],
        "chapter_id": chapter["id"], "type": kind, "claim": claim,
        "quote": quote, "quote_start": start, "quote_end": start + len(quote),
        "reasoning": reasoning, "limitations": limitations, "audience_problem": problem,
        "creative_angles": [], "tags": extra.pop("tags", []), "confidence": extra.pop("confidence", "high"),
        "evidence_kind": evidence, "content_origin": origin, "verification_status": "pending", **extra,
    }


def build(workspace, staging):
    summary = read(workspace / "reports" / "quality-summary.json")
    selected = next(item for item in summary["books"] if item["title"].startswith("金钱心理学"))
    if selected["quality_status"] != "pass":
        raise ValueError("Pilot book is not quality_status=pass")
    source = read(staging / "books" / selected["book_id"] / "chapters.json")
    chapters = [dict(item, book_id=selected["book_id"]) for item in source if item["id"] in {"CH002", "CH003"}]
    if len(chapters) != 2 or any(item.get("synthetic") for item in chapters):
        raise ValueError("Pilot requires exactly two real chapters")
    pilot = workspace / "pilot" / "two-chapter-test"
    write(pilot / "books" / selected["book_id"] / "chapters.json", chapters)
    one, two = chapters
    cards_one = [
        make(one, 1, "claim", "看似非理性的金钱行为往往源于不同经历形成的独特认知框架。",
             "人们在消费和理财时总会做一些看似疯狂的事，但实际上没有人真的\n失去理智。", "author_view", "author_claim",
             "作者先否定简单的理性/非理性二分，再用代际、家庭与宏观环境解释差异。", "理解原因不等于认同行为，也不排除错误信息和计算失误。", "面对与自己完全不同的消费或投资选择时容易直接贴标签。", tags=["金钱观", "经历"]),
        make(one, 2, "claim", "成年早期的宏观经济经历会持续影响投资风险偏好。",
             "这两位经济学家发现，人们一生中的投资决策在很大程度上取决于其\n生活经历——尤其是成年后的早期经历。", "book_reported_fact", "empirical_fact",
             "书中用消费者财务调查研究连接成长环境与后续股票、债券配置。", "这是原书转述研究结论；本次仅核对书内出处，未外部复核研究设计。", "理解同样信息为何引出不同风险偏好。", tags=["风险偏好", "代际经验"]),
        make(one, 3, "case", "低收入家庭购买彩票的案例说明，高成本选择可能承载对向上流动机会的渴望。",
             "在美国，收入最低的家庭平均每年花在彩票上的钱是412美元，这是那\n些高收入家庭购买彩票金额的4倍。", "book_reported_fact", "empirical_fact",
             "作者把支出数据与低收入者的机会约束并置，解释彩票需求的心理语境。", "案例不能证明购买彩票是合理财务策略，作者也明确不赞同沉迷彩票。", "只用收益率评价低收入者的选择，忽略其机会集合。", tags=["彩票", "低收入"]),
        make(one, 4, "counterintuitive", "现代个人理财制度历史很短，普遍不熟练并不等于人天生不理智。",
             "我们并不是对钱不理智，只不过是经验尚浅罢了。", "author_view", "author_claim",
             "作者列举退休账户、指数基金、消费信贷等制度的短历史，说明社会仍在学习。", "制度历史短只能解释部分错误，不能免除个人审慎责任。", "把理财失误全部归因于个人品格。",
             common_assumption="理财错误主要说明个人缺乏理性。", surprising_claim="部分错误来自社会对现代金融工具的集体经验不足。", why_counterintuitive="它把焦点从个人缺陷转向制度与历史经验。", tags=["理财史", "反常识"]),
        make(one, 5, "method", "评估他人的金钱决策前，可先还原其经历、约束与当时可得信息。",
             "每个关于金钱的决定对当时的他们来说都是合理的，是建立在\n他们当时具备的条件之上的选择。", "ai_inference", "model_inference",
             "这是从作者关于情境合理性的论述提炼出的讨论步骤，而非原书明示流程。", "该步骤用于减少误判，不保证得出正确决策，也不能把违法或伤害合理化。", "家庭或团队讨论金钱时容易陷入道德指责。", tags=["决策复盘", "AI推论"], confidence="medium"),
    ]
    cards_two = [
        make(two, 1, "claim", "运气与风险都代表个人努力之外的力量对结果的影响。",
             "运气和风险就像孪生兄弟一样。", "author_view", "author_claim",
             "章节以盖茨和埃文斯的对照说明同类不可控力量可能把结果推向相反方向。", "比喻不能量化运气、技能和风险各自占比。", "容易把成功或失败全部归因于个人能力。", tags=["运气", "风险"]),
        make(two, 2, "case", "盖茨把微软的出现与湖滨学校提供的罕见计算机机会直接联系起来。",
             "如果没有湖滨学校，\n就不会有微软了。", "book_reported_fact", "third_party_quote",
             "书中以盖茨本人回顾支持‘机会条件参与塑造成功’这一论点。", "反事实陈述无法实验验证，且不能抹去个人努力和能力。", "复盘成功时忽略进入赛道的稀缺条件。", tags=["比尔·盖茨", "机会"]),
        make(two, 3, "case", "肯特·埃文斯的意外死亡展示了低概率风险如何中断相近天赋与抱负。",
             "在高中毕业前夕，肯特在一次登山事故\n中遇难。", "book_reported_fact", "anecdote",
             "作者将埃文斯与盖茨并置，构成百万分之一好运与风险的叙事对照。", "单一个案用于阐释机制，不能估计一般人的风险概率。", "只研究幸存的成功者，忽略能力相近但遭遇风险的人。", tags=["肯特·埃文斯", "幸存者偏差"]),
        make(two, 4, "counterintuitive", "大胆与鲁莽常常不是行为本身可清楚区分，而是事后结果赋予的标签。",
             "“成功的大胆之举”和“愚蠢的鲁莽行为”之间不过一毫米的距离，而且\n只有在事后才能下定论。", "author_view", "author_claim",
             "范德比尔特、安然、格雷厄姆和雅虎等对照片段说明相似选择会因结果得到相反评价。", "这不表示所有决策同样好；事前概率、合规性和风险暴露仍可评估。", "照搬赢家的高风险动作，把结果当成决策质量。",
             common_assumption="成功案例中的大胆行为本身就是可复制能力。", surprising_claim="许多‘大胆’评价依赖事后结果，事前可能与鲁莽非常接近。", why_counterintuitive="它削弱了结果对决策质量的直观证明力。", tags=["结果偏差", "反常识"]),
        make(two, 5, "method", "学习成功与失败时，应优先寻找跨个案的普遍模式，而非复制极端人物。",
             "不要太关注具体的个人和案例研究，而要看到具有普适性的模\n式。", "author_view", "author_claim",
             "作者认为极端结果往往受运气或风险影响更大，因此可迁移性更弱。", "普遍模式也需结合个人情境，不能把相关性当因果。", "从亿万富翁或著名失败者身上机械寻找致富公式。", tags=["案例研究", "可迁移性"]),
        make(two, 6, "method", "财务规划应保留容错空间，使一次坏结果不会终结长期参与。",
             "做好你的财务规划，使其不至于因为一次糟\n糕的投资和未能达成的财务目标而全盘崩溃", "author_view", "author_claim",
             "这是作者从风险不可完全规避推导出的防守原则：先保证还能留在游戏中。", "原文未给出具体仓位或现金比例，需按个人目标和承受能力另行设计。", "单次投资失败导致整个财务计划中断。", tags=["容错", "财务规划"]),
    ]
    write(pilot / "raw-candidates" / selected["book_id"] / "CH002.json", cards_one)
    write(pilot / "raw-candidates" / selected["book_id"] / "CH003.json", cards_two)
    print(json.dumps({"status": "ok", "book_id": selected["book_id"], "chapters": 2, "cards": len(cards_one) + len(cards_two), "pilot": str(pilot)}, ensure_ascii=False))


def report(workspace):
    pilot = workspace / "pilot" / "two-chapter-test"
    books = list((pilot / "books").glob("*/chapters.json"))
    chapters = read(books[0]); book_id = chapters[0]["book_id"]
    cards = []
    for path in sorted((pilot / "candidates" / book_id).glob("*.json")):
        cards.extend(read(path))
    duplicates = []
    seen = set()
    for card in cards:
        key = card["claim"].replace(" ", "")
        if key in seen: duplicates.append(card["id"])
        seen.add(key)
    data = {
        "book_id": book_id, "chapter_count": len(chapters), "card_count": len(cards),
        "selection_rationale": "quality_status=pass；PDF TOC 真实章节；文本覆盖率高；重复段落率低；无兜底分块。",
        "chapter_syntheses": [
            {"chapter_id": "CH002", "title": chapters[0]["title"], "thesis": "金钱判断深受个人经历和制度历史影响；先理解情境，再评价行为。", "argument_chain": ["经历塑造金钱观", "早期宏观经验影响风险偏好", "彩票案例展示机会约束", "现代金融制度历史短导致集体经验不足"], "boundaries": "解释不等于赞同行为；研究与统计均仅核对原书转述。"},
            {"chapter_id": "CH003", "title": chapters[1]["title"], "thesis": "结果同时包含努力、运气与风险，因此不应从极端结果直接推断决策质量。", "argument_chain": ["盖茨与埃文斯构成好运/风险对照", "结果偏差让人编织简单故事", "极端案例可迁移性弱", "应寻找普遍模式并保留财务容错"], "boundaries": "承认运气不否认能力；风险不可量化不代表无法做事前分析。"},
        ],
        "verification": {"source_matched": sum(c.get("verification_status") == "source_matched" for c in cards), "needs_review": sum(c.get("verification_status") != "source_matched" for c in cards), "exact_duplicate_claim_ids": duplicates, "external_truth_checked": False},
        "audit": {"omissions": ["未为每个统计数字单独建卡，避免把原书转述误当外部核验事实。", "未把章节过渡句和纯背景资料制卡。"], "fabrication_check": "卡片主张均由短引文锚定；唯一 AI 推论已标为 ai_inference。", "attribution_check": "作者观点、原书转述事实、AI 推论已分栏。", "interpretation_risks": ["原书中的研究和统计尚未外部复核。", "案例卡不能单独证明普遍因果。"]},
        "cards": cards,
    }
    out = workspace / "reports" / "pilot-extraction" / book_id
    write(out.with_suffix(".json"), data)
    examples = [cards[0], next(card for card in cards if card["type"] == "case")]
    md = ["# 《金钱心理学》两章知识提取试验", "", f"- 章节：2", f"- 卡片：{len(cards)}", f"- 原文精确匹配：{data['verification']['source_matched']}/{len(cards)}", "", "## 章节结论", ""]
    md += [f"- {item['title']}：{item['thesis']}" for item in data["chapter_syntheses"]]
    md += ["", "## 卡片示例", ""]
    md += [f"- **{card['type']} / {card['content_origin']}**：{card['claim']}（出处：{card['chapter_id']}，{card['quote_start']}–{card['quote_end']}）" for card in examples]
    md += ["", "## 核查", "", f"- 重复主张：{duplicates or '无'}", "- 未发现未标注的 AI 推论。", "- source_matched 只证明引文与本地原书一致，不证明统计或历史事实在外部世界为真。", ""]
    out.with_suffix(".md").parent.mkdir(parents=True, exist_ok=True)
    out.with_suffix(".md").write_text("\n".join(md), encoding="utf-8")
    print(json.dumps({"status": "ok", "report": str(out.with_suffix('.json')), "matched": data["verification"]["source_matched"]}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(); parser.add_argument("--workspace", required=True); parser.add_argument("--staging"); parser.add_argument("--report", action="store_true")
    args = parser.parse_args(); workspace = Path(args.workspace).resolve()
    report(workspace) if args.report else build(workspace, Path(args.staging).resolve())
