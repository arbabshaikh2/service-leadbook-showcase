import os, threading, sys
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.abspath(__file__))
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
base=sys.argv[1] if len(sys.argv)>1 else f'http://127.0.0.1:{srv.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or p.chromium.executable_path, headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 failures=[]
 for label,viewport in [('desktop',{'width':1440,'height':1000}),('mobile',{'width':390,'height':844})]:
  ctx=browser.new_context(viewport=viewport,accept_downloads=True); page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'roofing.html'); page.locator('#requestForm button').focus();page.keyboard.press('Enter')
  assert page.evaluate('document.activeElement.id')=='name';assert page.locator('#name').get_attribute('aria-invalid')=='true';assert page.locator('#err-name').inner_text()
  page.locator('#name').fill('Keyboard Sample');page.locator('#email').fill('keyboard@example.com');page.locator('#service').select_option('Roof inspection');page.locator('#window').select_option(index=1);page.locator('#consent').check();page.locator('#requestForm button').focus();page.keyboard.press('Enter');page.locator('#feedback a').focus();page.keyboard.press('Enter');page.wait_for_url('**/dashboard.html?niche=roofing')
  stage=page.get_by_role('combobox',name='Stage for Keyboard Sample');stage.focus();page.keyboard.press('ArrowDown');stage.wait_for();assert stage.input_value()=='Qualified'
  active=page.evaluate('({tag:document.activeElement.tagName,label:document.activeElement.getAttribute("aria-label")})')
  print(label,'stage-change focus:',active,flush=True)
  if active['label']!='Stage for Keyboard Sample': failures.append(label+': stage change lost focus')
  else:
   assert stage.evaluate('(e)=>parseFloat(getComputedStyle(e).outlineWidth)>=3 && getComputedStyle(e).outlineStyle!=="none"')
   assert page.locator('#pipeline-status').inner_text()=='Keyboard Sample moved to Qualified.'
   assert stage.evaluate('(e)=>{const a=e.getBoundingClientRect(),b=document.querySelector("#board").getBoundingClientRect();return a.left>=b.left+3&&a.right<=b.right-3&&a.left>=0&&a.right<=innerWidth}')
   page.screenshot(path='/tmp/leadbook-keyboard-'+label+'.png',full_page=True)
  page.keyboard.press('Tab');nextfocus=page.evaluate('document.activeElement.textContent.trim()');print(label,'next tab:',nextfocus[:120],flush=True)
  if nextfocus!='View request & log': failures.append(label+': next Tab did not reach record action')
  btn=page.get_by_role('button',name='View request & log');btn.focus();page.keyboard.press('Enter');assert page.locator('#modal').is_visible();assert page.evaluate('document.activeElement.id')=='close';assert page.locator('.wrap').evaluate('(e)=>e.inert');page.keyboard.press('Shift+Tab');assert page.evaluate('document.activeElement.id')=='close';page.keyboard.press('Tab');assert page.evaluate('document.activeElement.id')=='close';page.keyboard.press('Escape');assert page.locator('#modal').is_hidden();assert not page.locator('.wrap').evaluate('(e)=>e.inert');assert btn.evaluate('(e)=>e===document.activeElement');page.reload();assert stage.input_value()=='Qualified'
  if not failures:
   assert page.locator('#pipeline-status').get_attribute('role')=='status'
   stage.focus();stage.select_option('Lost');assert stage.evaluate('(e)=>e===document.activeElement')
   page.goto(base+'roofing.html');page.locator('#name').fill('Second Keyboard Sample');page.locator('#email').fill('second@example.com');page.locator('#service').select_option('Roof inspection');page.locator('#window').select_option(index=1);page.locator('#consent').check();page.locator('#requestForm button').click();page.locator('#feedback a').click();stage.wait_for()
   stage.focus();stage.select_option('Qualified');assert stage.input_value()=='Lost';assert stage.evaluate('(e)=>e===document.activeElement');assert 'Stage unchanged' in page.locator('#pipeline-status').inner_text()
   assert page.get_by_role('combobox',name='Stage for Second Keyboard Sample').input_value()=='New'
   page.reload();assert stage.input_value()=='Lost'
  assert not errors,errors;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  ctx.close()
 browser.close()
 srv.shutdown()
 if failures: print('\n'.join(failures));sys.exit(1)
 print('PASS: keyboard focus restoration, validation, next Tab, modal return, persistence / both viewports')
