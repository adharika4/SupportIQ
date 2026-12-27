"""Run against the browser demo served on localhost:8123."""

from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=shutil.which("chromium"), args=["--no-sandbox"]
    )
    page = browser.new_page()
    page.set_default_timeout(3000)
    page.goto("http://localhost:8123")

    def click(text):
        page.get_by_text(text, exact=True).first.click()

    def login(password, action="Sign in"):
        page.fill("[name=name]", "localtest")
        page.fill("[name=password]", password)
        page.locator("form .primary").click()

    click("Get started")
    login("test-password")
    click("New ticket")
    for name, value in zip(
        ["name", "title", "body"],
        ["Test", "Private sample topic", "DNS lookup failure"],
    ):
        page.fill(f"[name={name}]", value)
    click("Analyze ticket")
    page.locator(".source").wait_for()
    assert "Private sample topic" not in page.evaluate("JSON.stringify(localStorage)")
    click("Sign out")
    click("Sign in")
    login("bad-password")
    page.locator("[role=alert]").wait_for()
    login("test-password")
    page.locator("article h1").get_by_text("Private sample topic").wait_for()
    click("Sign out")
    click("Explore demo")
    page.locator(".ticket").first.wait_for()
    assert "Private sample topic" not in page.inner_text("body")
    print("Profile tests passed")
    browser.close()
