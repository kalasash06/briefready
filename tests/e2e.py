"""Browser test of the main workflow. Run `npm run build && npx vite preview`, then `python3 tests/e2e.py`.

There is no API in preview mode, so this also exercises the rules fallback.
"""
import os
import tempfile
from playwright.sync_api import sync_playwright

TMP = tempfile.gettempdir()

with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(viewport={"width": 1280, "height": 900})
    context.grant_permissions(["clipboard-read", "clipboard-write"])
    page = context.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())

    page.goto("http://localhost:4173")
    page.screenshot(path=os.path.join(TMP, "briefready-home.png"))
    page.get_by_role("button", name="Bakery website").click()
    page.get_by_role("button", name="Review request").click()
    page.get_by_text("still open").wait_for()
    page.screenshot(path=os.path.join(TMP, "briefready-result.png"), full_page=True)

    brief = page.get_by_role("textbox", name="Project brief")
    page.get_by_label("Wording for Feature").first.fill("Online menu with prices")
    assert "Online menu with prices" in brief.input_value()
    page.get_by_role("button", name="Copy").first.click()
    assert page.evaluate("navigator.clipboard.readText()") == brief.input_value()

    brief.fill("my own brief")
    page.reload()
    assert brief.input_value() == "my own brief"
    page.get_by_role("button", name="Discard my text edits").click()
    assert "PROJECT BRIEF" in brief.input_value()

    page.set_viewport_size({"width": 375, "height": 800})
    overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    assert overflow <= 0, f"phone layout overflows by {overflow}px"
    page.get_by_role("button", name="Clear draft and start again").click()
    page.get_by_label("Paste the client").wait_for()

    assert not errors, errors
    print("E2E OK")
    browser.close()
