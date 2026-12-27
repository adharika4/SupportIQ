from engine import analyze

examples = [
    ("My ETL has exceeded the API quota", "KB-101"),
    ("Where is my password reset email?", "KB-102"),
    ("I replaced my phone and lost 2FA", "KB-103"),
    ("Authorization returns 401 on token refresh", "KB-104"),
    ("How do I map spreadsheet columns?", "KB-105"),
    ("Webhook delivery is stuck", "KB-106"),
    ("My teammate cannot view our report", "KB-107"),
    ("Can I upgrade my plan?", "Needs info"),
    ("Cancel the upload", "Needs info"),
    ("Someone stole my credentials", "Escalated"),
    ("A stolen token was used yesterday", "Escalated"),
    ("There is an outage on the dashboard", "Escalated"),
]
if __name__ == "__main__":
    for text, target in examples:
        result = analyze(text)
        print("|", text, "|", target, "|", result["source"] or result["route"], "|")
