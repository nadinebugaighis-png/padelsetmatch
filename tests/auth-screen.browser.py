import asyncio
import json
from pathlib import Path
from playwright.async_api import async_playwright, expect

SCREENSHOTS = Path(__file__).parent / 'screenshots'
SCREENSHOTS.mkdir(exist_ok=True)
expect.set_options(timeout=15000)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={'width': 1280, 'height': 1800}, locale='en-US')
        page = await context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda m: m.type == 'error' and print('CONSOLE:', m.text))
        signup_requests = []
        async def reject_test_signup(route):
            signup_requests.append(route.request.post_data_json)
            await route.fulfill(status=400, content_type='application/json', body=json.dumps({'code': 'weak_password', 'msg': 'weak password'}))
        await page.route('**/auth/v1/signup*', reject_test_signup)
        try:
            await page.goto('http://localhost:8080/', wait_until='domcontentloaded')
            await expect(page.locator('main')).to_have_attribute('aria-busy', 'false')
            await expect(page.get_by_role('button', name='Continue with Google', exact=True)).to_be_visible()
            await expect(page.get_by_role('heading', name='Join the club', exact=True)).to_be_visible()
            await page.get_by_role('button', name='Got it', exact=True).click()
            await expect(page.get_by_role('tablist')).to_have_count(0)
            await expect(page.get_by_role('checkbox')).to_have_count(0)
            await expect(page.get_by_label('Confirm password', exact=True)).to_have_count(0)
            await expect(page.get_by_role('link', name='Terms of Use', exact=True)).to_be_visible()
            await expect(page.get_by_role('link', name='Privacy Policy', exact=True)).to_be_visible()
            await page.screenshot(path=str(SCREENSHOTS / 'desktop.png'))
            print('check 1 ok: calm desktop signup and inline agreement')
            await page.get_by_label('Email', exact=True).fill('signup-check@example.com')
            await page.get_by_label('Password', exact=True).fill('example-password-123')
            await page.get_by_role('button', name='Show password', exact=True).click()
            await expect(page.get_by_label('Password', exact=True)).to_have_attribute('type', 'text')
            await page.get_by_role('button', name='Hide password', exact=True).click()
            await expect(page.get_by_label('Password', exact=True)).to_have_attribute('type', 'password')
            await page.get_by_role('button', name='Create account', exact=True).click()
            await expect(page.get_by_text('This password is too common.', exact=True)).to_be_visible()
            assert len(signup_requests) == 1
            assert signup_requests[0]['email'] == 'signup-check@example.com'
            assert signup_requests[0]['password'] == 'example-password-123'
            print('check 2 ok: one password submits without checkbox, request mocked, no account created')
            await page.get_by_role('button', name='Sign in', exact=True).click()
            await expect(page.get_by_role('heading', name='Welcome back', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Forgot password?', exact=True)).to_be_visible()
            await expect(page.get_by_label('Password', exact=True)).to_have_attribute('autocomplete', 'current-password')
            await page.get_by_role('button', name='Create account', exact=True).click()
            await expect(page.get_by_role('heading', name='Join the club', exact=True)).to_be_visible()
            print('check 3 ok: bottom link switches signup and sign-in')
            await page.goto('http://localhost:8080/', wait_until='domcontentloaded')
            await expect(page.locator('main')).to_have_attribute('aria-busy', 'false')
            await expect(page.get_by_role('button', name='Continue with Google', exact=True)).to_be_visible()
            await page.set_viewport_size({'width': 393, 'height': 852})
            await expect(page.get_by_role('button', name='Continue with Apple', exact=True)).to_be_in_viewport()
            await expect(page.get_by_role('button', name='Sign in', exact=True)).to_be_in_viewport()
            assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            await page.screenshot(path=str(SCREENSHOTS / 'phone.png'))
            print('check 4 ok: phone signup fits without horizontal overflow')
            await page.get_by_role('button', name='Language: English', exact=True).click()
            await page.get_by_role('option', name='Español', exact=True).click()
            await expect(page.get_by_role('heading', name='Únete al club', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Continuar con Google', exact=True)).to_be_visible()
            await page.screenshot(path=str(SCREENSHOTS / 'spanish.png'))
            print('check 5 ok: Spanish signup translations')
            assert not errors, errors
        except Exception:
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SCREENSHOTS / 'failure.png'))
            raise
        await browser.close()

asyncio.run(main())
