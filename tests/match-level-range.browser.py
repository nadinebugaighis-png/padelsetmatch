import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
ROOT=Path('/tmp/browser/level')
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser,viewport={'width':393,'height':852})
  page=await context.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR',e))
  page.on('console',lambda m: print('CONSOLE',m.text[:200]) if m.type=='error' else None)
  try:
   await page.goto('http://localhost:8080/app/events/new',wait_until='domcontentloaded')
   more=page.locator('button[aria-expanded]').filter(has_text='MORE')
   await expect(more).to_be_visible()
   await more.click()
   await page.get_by_role('button',name='Got it').click()
   val=page.get_by_test_id('level-range-value')
   await expect(val).to_have_text('All levels')
   lo=page.get_by_role('slider',name='Lowest level',exact=True)
   hi=page.get_by_role('slider',name='Highest level',exact=True)
   await lo.focus()
   for _ in range(27): await page.keyboard.press('ArrowRight')
   await hi.focus()
   for _ in range(34): await page.keyboard.press('ArrowLeft')
   await expect(val).to_have_text('2.7–3.6')
   await expect(page.get_by_text('Intermediate to Intermediate High',exact=True)).to_be_visible()
   await val.evaluate("e => e.scrollIntoView({block:'center'})")
   await page.screenshot(path=str(ROOT/'new.png'))
   assert await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
   print('check 1 ok: new match range reads 2.7-3.6')
   # drag the low thumb with the pointer, as on a phone
   box=await lo.bounding_box()
   await page.mouse.move(box['x']+box['width']/2, box['y']+box['height']/2)
   await page.mouse.down(); await page.mouse.move(box['x']+box['width']/2+20, box['y']+box['height']/2, steps=5); await page.mouse.up()
   await expect(val).not_to_have_text('2.7–3.6')
   print('check 1b ok: dragging moves the low end to', await val.inner_text())
   await page.goto('http://localhost:8080/app/events/cbcc511f-85dd-4f01-9a64-b888ab2f721b/edit',wait_until='domcontentloaded')
   val=page.get_by_test_id('level-range-value')
   await expect(val).to_have_text('3.5–4.4')
   await val.evaluate("e => e.scrollIntoView({block:'center'})")
   await page.screenshot(path=str(ROOT/'edit.png'))
   print('check 2 ok: existing game opens at its own numbers')
  except Exception:
   print('URL',page.url); print(await page.locator('body').aria_snapshot()); await page.screenshot(path=str(ROOT/'failure.png')); raise
  finally:
   await browser.close()
asyncio.run(main())
