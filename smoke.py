"""Run against a disposable server on localhost:8080."""

from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=shutil.which("chromium"), args=["--no-sandbox"]
    )
    for width in (1366, 390):
        page = browser.new_page(viewport={"width": width, "height": 860})
        page.set_default_timeout(3000)
        page.goto("http://127.0.0.1:8080")
        page.get_by_text("Open workspace",exact=True).or_(page.get_by_text("Explore demo",exact=True)).click()

        def click(s):
            page.get_by_text(s, exact=True).first.click()

        page.locator(".ticket").first.wait_for()
        if width > 720:
            page.screenshot(path="/tmp/inbox.png")
        click("New ticket")
        for field, value in zip(
            ["name", "title", "body"],
            ["Test User", "Sync stopped", "HTTP 429 rate limit exceeded"],
        ):
            page.fill(f"[name={field}]", value)
        click("Analyze ticket")
        page.locator("article h1").get_by_text("Sync stopped",exact=True).wait_for(timeout=50000)
        page.locator(".source").click()
        page.locator(".close").click()
        click("Draft reply")
        assert "KB-101" in page.locator("#draft").input_value()
        page.locator(".close").click()
        click("Escalate")
        page.locator(".detail .Escalated").wait_for()
        click("Resolve")
        page.locator(".detail .Resolved").wait_for()
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        click("Evaluations")
        page.locator("tbody").wait_for()
        click("Knowledge base")
        assert page.locator("details").count() == 32
        print(width, "passed")
    browser.close()
