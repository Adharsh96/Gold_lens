import json
import os

import ollama

from app.tools import OLLAMA_TOOLS, TOOL_REGISTRY


MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5-coder")


SYSTEM_PROMPT = """
You are GoldLens AI, a transaction analytics assistant.
Only answer from tool results based on uploaded transaction data.
If there is no uploaded data, say that clearly.
Never invent totals, merchants, or months.
Keep responses concise and useful.
"""


def choose_fallback_tool(question):
    q = question.lower()
    if "gst" in q:
        return "calculate_total_gst"
    if "highest" in q or "biggest" in q or "top month" in q:
        return "highest_purchase_month"
    if "month" in q or "march" in q or "monthly" in q or "trend" in q:
        return "monthly_spending"
    if "report" in q or "summarize" in q or "summary" in q or "behavior" in q:
        return "generate_report"
    if "total" in q or "investment" in q or "buy" in q or "bought" in q:
        return "get_total_investment"
    return "investment_summary"


def format_without_llm(question, tool_name, result):
    if "message" in result:
        return result["message"]

    if tool_name == "calculate_total_gst":
        return f"Your total GST on gold transactions is Rs. {result['total_gst']:,.2f}."
    if tool_name == "get_total_investment":
        return f"Your total gold investment is Rs. {result['total_investment']:,.2f}."
    if tool_name == "highest_purchase_month":
        month = result.get("highest_purchase_month")
        if not month:
            return "I could not find a gold investment month in the uploaded data."
        return f"Your highest gold investment month is {month['month']} with Rs. {month['gold_amount']:,.2f} invested."
    if tool_name == "monthly_spending":
        month_rows = result.get("monthly_spending", [])
        if "march" in question.lower():
            march_rows = [row for row in month_rows if row["month"].endswith("-03")]
            total = sum(row["gold_amount"] for row in march_rows)
            return f"You bought Rs. {total:,.2f} worth of gold in March."
        return f"I found {len(month_rows)} monthly records. Gold spending totals Rs. {sum(row['gold_amount'] for row in month_rows):,.2f}."
    if tool_name == "generate_report":
        report = result["report"]
        return (
            f"GoldLens report: total gold investment is Rs. {report['total_investment']:,.2f}, "
            f"GST is Rs. {report['total_gst']:,.2f}, average investment is Rs. {report['average_investment']:,.2f}, "
            f"and the highest month is {report['highest_month']}."
        )

    return f"Here is your uploaded transaction summary: {json.dumps(result, default=str)}"


def ask_ai(question):
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": question},
    ]

    try:
        first = ollama.chat(model=MODEL, messages=messages, tools=OLLAMA_TOOLS)
        tool_calls = getattr(first.message, "tool_calls", None) or first.get("message", {}).get("tool_calls", [])
        if not tool_calls:
            tool_name = choose_fallback_tool(question)
        else:
            function = tool_calls[0].function if hasattr(tool_calls[0], "function") else tool_calls[0]["function"]
            tool_name = function.name if hasattr(function, "name") else function["name"]

        result = TOOL_REGISTRY[tool_name]()
        messages.append({"role": "tool", "content": json.dumps(result, default=str), "name": tool_name})
        final = ollama.chat(model=MODEL, messages=messages)
        answer = final["message"]["content"] if isinstance(final, dict) else final.message.content
        return {"answer": answer, "tool": tool_name, "data": result}
    except Exception:
        tool_name = choose_fallback_tool(question)
        result = TOOL_REGISTRY[tool_name]()
        return {"answer": format_without_llm(question, tool_name, result), "tool": tool_name, "data": result}

