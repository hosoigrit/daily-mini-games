"""Run from deploy/production after build. No external page requests."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0), partial(Handler,directory='dist'))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    page.set_default_timeout(7000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    def guard(route):
        if route.request.url.startswith(base):route.continue_()
        else:
            errors.append(route.request.url)
            route.abort()
    page.route('**/*',guard)
    for width,height in [(320,568),(1280,800)]:
        page.set_viewport_size(dict(width=width,height=height))
        page.goto(base)
        page.wait_for_selector('nav button')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        assert page.locator('.card').count()==17
        page.get_by_role('button',name='アクション',exact=True).click()
        assert page.locator('.card:visible').count()==1
        assert 'もちロケット' in page.locator('.card:visible').inner_text()
    urls=page.locator('.card').evaluate_all('cards=>cards.map(c=>c.href)')
    for url in urls:
        assert page.goto(url).status==200
        page.wait_for_load_state('networkidle')
        assert page.title() and page.locator('body').is_visible()
        if '0017_' in url:
            page.locator('[data-c="practice"]').click()
            page.locator('[data-c="skip"]').click()
            page.locator('[data-c="new"]').wait_for()
        if '0016_' in url:
            page.locator('[data-k=go]').click()
            page.locator('[data-k=practice]').click()
            page.wait_for_selector('.spot')
        if '0014_' in url:
            page.locator('[data-id=map]').click()
            page.locator('[data-id=L0]').click()
            page.wait_for_selector('[data-id=pause]')
        if '0006_' in url:
            page.locator('#start').click()
        print(url, page.title())
    browser.close()
server.shutdown()
assert not errors,errors
