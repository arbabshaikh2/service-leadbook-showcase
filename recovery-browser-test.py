import os,json,threading,sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from functools import partial
root=os.path.dirname(os.path.abspath(__file__))
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:'+str(srv.server_port)+'/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or p.chromium.executable_path,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for label,viewport in [('desktop',{'width':1440,'height':1000}),('mobile',{'width':390,'height':844})]:
  ctx=browser.new_context(viewport=viewport,accept_downloads=True)
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'hvac.html');page.get_by_role('link',name='Explore the callback recovery desk').click()
  page.get_by_role('heading',name='Never chase a customer twice.').wait_for()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'page overflow'
  click=lambda x:page.locator('#'+x).click()
  page.locator('#consent').check();page.get_by_role('button',name='Capture enquiry').click()
  assert not page.locator('#consent').is_checked();click('replay');assert 'Replay ignored' in page.locator('#feedback').inner_text();assert page.locator('#selected option').count()==1
  click('missed');click('missed');assert page.locator('#queue tbody tr').count()==1
  page.locator('#owner').select_option('Morgan · Service desk');click('handled');assert 'Cancelled' in page.locator('#queue').inner_text()
  click('advance');click('run');assert 'Skipped' in page.locator('#queue').inner_text();assert 'Morgan' in page.locator('#queue').inner_text();assert 'skipped' in page.locator('#audit').inner_text().lower()
  page.reload();assert 'Skipped' in page.locator('#queue').inner_text();page.locator("#consent").check()
  page.get_by_role('button',name='Capture enquiry').click();click('missed');click('advance');click('run');assert 'Simulated' in page.locator('#queue').inner_text()
  page.locator('#consent').check();page.get_by_role('button',name='Capture enquiry').click();click('missed');click('pause');click('advance');click('run');assert 'Queued' in page.locator('#queue').inner_text();click('reply');click('pause');click('run');assert page.locator('#queue tbody tr').last.inner_text().count('Skipped')
  page.locator('#consent').uncheck();page.get_by_role('button',name='Capture enquiry').click();click('missed');assert page.locator('#queue tbody tr').count()==3
  page.locator('#consent').check();page.locator('#urgent').check();page.get_by_role('button',name='Capture enquiry').click();click('missed');assert 'Escalated' in page.locator('#detail').inner_text()
  page.locator('#urgent').uncheck();page.locator('#consent').check();page.get_by_role('button',name='Capture enquiry').click();click('missed');click('optout');click('advance');click('run');assert 'Contact opted out' in page.locator('#detail').inner_text()
  with page.expect_download() as d:click('download')
  data=json.load(open(d.value.path()));assert len(data['inquiries'])==6 and len(data['actions'])==4
  assert [a['status'] for a in data['actions']]==['Skipped','Simulated','Skipped','Skipped']
  assert len(data['suppressed'])==1 and data['suppressed'][0]=='C-01'
  assert not errors, errors
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'page overflow after queue'
  page.screenshot(path='/tmp/leadbook-recovery-'+label+'.png',full_page=True)
  page.on('dialog',lambda dialog:dialog.accept());click('reset');assert 'No follow-ups' in page.locator('#queue').inner_text()
  page.reload();assert 'No enquiries yet' in page.locator('#selected').inner_text()
  print(label,'PASS: 6 inquiries, 4 actions, 3 suppressed/skipped, 1 simulated, reload/export/reset, no JS errors or overflow')
  ctx.close()
 browser.close()
srv.shutdown()
