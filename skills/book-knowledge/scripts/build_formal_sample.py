#!/usr/bin/env python3
"""Build a reviewed cross-book sample from chapters read in full by the agent."""
import argparse
import json
from pathlib import Path


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def chapter(workspace, book_id, chapter_id):
    return next(item for item in read(workspace / "books" / book_id / "chapters.json") if item["id"] == chapter_id)


def card(book_id, chapter, number, kind, claim, quote, origin, evidence, reasoning, limitations, problem, tags, **extra):
    start = chapter["text"].index(quote)
    return {
        "id": f"{book_id}:{chapter['id']}:C{number:02d}", "book_id": book_id,
        "chapter_id": chapter["id"], "type": kind, "claim": claim,
        "quote": quote, "quote_start": start, "quote_end": start + len(quote),
        "reasoning": reasoning, "limitations": limitations, "audience_problem": problem,
        "tags": tags, "confidence": extra.pop("confidence", "high"),
        "evidence_kind": evidence, "content_origin": origin,
        "verification_status": "pending", **extra,
    }


def build(workspace):
    selections = [
        ("2022-------383086ffb49f4978a54671a81-da7f2d0b0c", "CH008"),
        ("_-90-------2016----cj5----7adaa6428e-78f5b8be8c", "CH006"),
        ("6-5-------2016----e36434b4c2c53c7579-dd84fb4620", "CH007"),
    ]
    chapters = {(bid, cid): chapter(workspace, bid, cid) for bid, cid in selections}
    naval_id, island_id, rich_id = (item[0] for item in selections)
    naval = chapters[(naval_id, "CH008")]
    island = chapters[(island_id, "CH006")]
    rich = chapters[(rich_id, "CH007")]

    packs = {
        (naval_id, "CH008"): [
            card(naval_id, naval, 1, "counterintuitive", "财富创造与投入工时没有必然关系，选择做什么、与谁做和何时做更关键。", "钱跟工作的努力程度没什么必然联系。", "author_view", "author_claim", "作者用餐厅每周工作80小时的反例，把努力放在方向、合作与时机之后。", "PDF 此处跨行把上一句末字与本句相连；本卡仅引用仍可逐字定位的片段。原文也未否认努力的重要性。", "长期辛苦却无法形成可积累资产。", ["财富创造", "工时", "反常识"], common_assumption="工作越久就必然越富有。", surprising_claim="工时与致富没有必然联系，方向和杠杆更重要。"),
            card(naval_id, naval, 2, "claim", "财富不是地位或货币本身，而是能脱离即时劳动持续产生收入的资产。", "财富是指在你睡觉时仍能为你赚\n钱的资产。", "author_view", "author_claim", "作者随后列举企业、程序、被投资的钱和可出租房产，统一到生产性资产。", "这是作者的操作性定义；资产仍可能亏损，也不表示收入完全无需维护。", "把高收入、身份和可持续财富混为一谈。", ["财富定义", "资产", "财务自由"]),
            card(naval_id, naval, 3, "counterintuitive", "仅靠出售个人时间难以获得可规模化财富。", "依靠出租时间是不可能致富的。", "author_view", "author_claim", "线性工时有上限，作者因此转向股权和可复制产品。", "措辞绝对；高薪劳动可成为资本积累起点，是否致富还取决于储蓄、投资和风险。", "收入随停止工作立即中断。", ["时间", "股权", "规模化"], common_assumption="提高时薪和工时足以通向财务自由。", surprising_claim="出租时间本身缺少规模化机制。"),
            card(naval_id, naval, 4, "method", "个人可优先使用无需第三方许可的代码和媒体杠杆放大产出。", "代码和媒体是不需要许可就能使用的杠杆。", "author_view", "author_claim", "与资本和劳动力需要出资者或追随者不同，数字产品复制边际成本低且可自主发布。", "无需许可不等于无需技能、平台、受众或合规成本；杠杆也会放大错误。", "缺资金、缺团队时不知道如何扩大个人产出。", ["杠杆", "代码", "媒体"]),
            card(naval_id, naval, 5, "method", "把独特专长与可复制杠杆结合，可视为‘把自己产品化’。", "总结：把自己产品化。", "author_view", "author_claim", "作者把‘自己’对应独特性、专长和责任，把‘产品化’对应杠杆与规模化。", "这是几十年的定位与积累，不是包装个人形象的速成方法。", "有专长但收入仍完全依赖逐小时交付。", ["专长", "产品化", "规模化"]),
        ],
        (island_id, "CH006"): [
            card(island_id, island, 1, "case", "艾伯放弃一天捕鱼并承受挨饿风险，换来第一件能提高生产率的资本设备。", "通过自我牺牲（挨饿），他创造了资本。", "book_reported_fact", "anecdote", "寓言把延迟消费、承担失败风险、制造渔网和生产率提升串成因果链。", "这是说明经济机制的虚构寓言，不是历史事实；现实投资还受融资和制度条件影响。", "难以理解储蓄为何是投资与增长的前提。", ["储蓄", "资本", "寓言"]),
            card(island_id, island, 2, "method", "延迟当期消费可以为创造未来生产能力腾出资源。", "他选择暂时延迟消费（吃鱼），是为了将来消费更多的产品（捕到更多的鱼）。", "author_view", "author_claim", "少消费一天释放劳动时间用于制网，成功后每天产量翻倍。", "延迟消费只有在投资项目有效时才提高未来消费；失败会造成真实损失。", "收入全部用于当期消费，无法形成生产性积累。", ["延迟消费", "投资", "生产率"]),
            card(island_id, island, 3, "claim", "资本的价值来自它帮助生产其他所需物品，而非设备本身。", "这张网或许可以给他带来更多的鱼。因此，这张网就是一种资本，是有价值的。", "author_view", "author_claim", "渔网的使用价值由新增鱼产出体现，形成资本—生产率—剩余的链条。", "资本的市场价值还取决于耐用性、替代技术、需求与所有权规则。", "把昂贵设备或物品自动当成资产。", ["资本定义", "生产率", "工具"]),
            card(island_id, island, 4, "counterintuitive", "健康经济的关键不是消费掉全部产出，而是由生产率提升形成可储蓄的剩余。", "这种剩余产品就是健康经济的命脉。", "author_view", "author_claim", "在寓言中，剩余鱼允许未来借贷、投资与分工，而此前全部消费使经济停在生存线。", "不能据此断言消费越少越好；需求不足和过度储蓄也可能造成现实问题。", "把当期消费增长等同于长期经济健康。", ["剩余", "储蓄", "反常识"], common_assumption="消费越多，经济就一定越健康。", surprising_claim="可投资的剩余才是后续增长的命脉。"),
            card(island_id, island, 5, "claim", "经济增长的底层机制是找到更有效率的方式生产人们需要的物品。", "找到了生产人类所需物品的更好方式。", "author_view", "author_claim", "章节从渔网到现代工具反复说明，创新和资本通过提高有限资源的产出改善生活。", "该定义突出供给与生产率，未完整涵盖分配、环境外部性和福祉衡量。", "只从货币、信贷或消费解释增长。", ["经济增长", "创新", "生产率"]),
        ],
        (rich_id, "CH007"): [
            card(rich_id, rich, 1, "case", "雷·克罗克用麦当劳说明，表面业务可以是汉堡，底层获利结构却是门店地产。", "我真正的生意是房地产。", "book_reported_fact", "third_party_quote", "原书称门店加盟者承担土地费用，地段成为分店成功和集团资产积累的关键。", "这是原书转述的演讲故事，本次未外部核验麦当劳地产规模或具体商业结构。", "只看产品收入，忽略企业控制的关键资产。", ["麦当劳", "商业模式", "房地产"]),
            card(rich_id, rich, 2, "claim", "职业提供劳动收入，事业则应围绕本人拥有的资产建立，两者不能混同。", "你的职业和你的事业有很大的差别。", "author_view", "author_claim", "作者用银行雇员并不拥有银行解释：任职身份不等于资产所有权。", "作者对‘事业’的定义特指资产项，和日常语言中的创业或职业事业不同。", "有稳定职业却没有属于自己的资产基础。", ["职业", "事业", "资产"]),
            card(rich_id, rich, 3, "method", "建立财务安全时，应把注意力从加薪转向持续购买能产生收入的资产。", "你的事业的重心是你的资产项，而不是你的收入项。", "author_view", "author_claim", "章节认为工资依赖持续工作，而资产收入能提供更独立的现金流。", "加薪也可用于积累资产；资产有风险，不能机械追求任何被命名为资产的东西。", "收入提高但净资产和非工资现金流没有增长。", ["资产项", "收入", "财务安全"]),
            card(rich_id, rich, 4, "claim", "是否适合某类资产取决于兴趣、理解程度和对规则的掌握。", "如果你喜爱你所投资的对象，了解它并懂得游戏的规则，风险就会降低。", "author_view", "author_claim", "作者用自己偏好房地产和小公司股票、他人未必适合房地产来强调能力圈。", "喜欢和了解只能降低部分风险，不能消除价格、流动性、杠杆或系统风险。", "照搬他人的热门资产配置。", ["能力圈", "投资风险", "资产选择"]),
            card(rich_id, rich, 5, "claim", "作者并不主张所有人创业；不愿经营公司者可以保留工作，同时建立资产。", "我并不鼓励那些不想创立自己公司的人也去这么干。", "author_view", "author_claim", "原文紧接着列出新公司高失败率，并明确给出继续上班的替代路径。", "原书的失败率数据未在本次外部核验；保留工作也不保证资产积累成功。", "把财富教育误读成人人都必须辞职创业。", ["创业", "适用边界", "工作"]),
            card(rich_id, rich, 6, "counterintuitive", "奢侈品应由资产产生的收入购买，而不是先用工资或贷款购买来显得富有。", "富人最后才买奢侈品，而穷人和中产阶级会先买下诸如大房子、珠宝、皮衣、宝石、游艇等奢侈品", "author_view", "author_claim", "作者把消费顺序与资产积累连接：先构筑资产项，再用其现金流支付享受。", "阶层概括过于宽泛；合理消费顺序仍取决于安全储备、目标和个人效用。", "高收入却因展示性消费和贷款无法积累资产。", ["奢侈品", "消费顺序", "反常识"], common_assumption="买得起奢侈品就代表已经富有。", surprising_claim="先买奢侈品可能阻断资产积累，真正顺序是资产在前。"),
        ],
    }
    total = 0
    for (book_id, chapter_id), cards in packs.items():
        write(workspace / "raw-candidates" / book_id / f"{chapter_id}.json", cards)
        total += len(cards)
    print(json.dumps({"status": "ok", "chapters": len(packs), "cards": total}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser();parser.add_argument("--workspace", required=True)
    args = parser.parse_args();build(Path(args.workspace).resolve())
