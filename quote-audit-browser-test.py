import os, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parent
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or p.chromium.executable_path,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for label,viewport in [('desktop',{'width':1440,'height':1000}),('mobile',{'width':390,'height':844})]:
  ctx=browser.new_context(viewport=viewport,accept_downloads=True)
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(base+'index.html');page.get_by_role('link',name='Open quote allocation review').click()
  page.wait_for_function("document.querySelector('#total').textContent==='8'")
  assert page.locator('#total').inner_text()=='8'
  assert page.locator('#over').inner_text()=='1'
  assert page.locator('#review').inner_text()=='6'
  assert page.locator('#split').inner_text()=='1'
  assert page.locator('#issues article').count()==7
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  page.screenshot(path='/tmp/quote-audit-'+label+'.png',full_page=True)
  page.locator('#filter').select_option('exception');assert page.locator('#issues article').count()==1
  page.locator('#filter').select_option('review');assert page.locator('#issues article').count()==6
  page.locator('#filter').select_option('all')
  with page.expect_download() as info: page.locator('#export').click()
  content=info.value.path().read_text();assert 'OVERALLOCATED' in content and 'UNKNOWN_REFERENCE' in content
  page.locator('#quotes').fill('wrong,header');assert page.locator('#export').is_disabled();assert page.locator('#over').inner_text()=='—'
  page.locator('#run').click();assert 'expected exactly' in page.locator('#status').inner_text();assert page.locator('#export').is_disabled()
  # Real local file upload via browser file inputs; no external endpoint.
  page.locator('#qfile').set_input_files({'name':'quotes.csv','mimeType':'text/csv','buffer':b'quote_id,line_id,item,quantity,status\nQ1,L1,Test,0.3,converted\n'})
  page.locator('#jfile').set_input_files({'name':'jobs.csv','mimeType':'text/csv','buffer':b'job_id,allocation_id,quote_id,line_id,quantity,status\nJ1,A1,Q1,L1,0.1,scheduled\nJ2,A1,Q1,L1,0.2,completed\n'})
  page.wait_for_function("document.querySelector('#jobs').value.includes('J2,A1')")
  page.locator('#run').focus();page.keyboard.press('Enter');assert page.locator('#split').inner_text()=='1';assert page.locator('#over').inner_text()=='0';assert page.locator('#review').inner_text()=='0'
  assert page.locator('#ledger').inner_text().count('Balanced split')==1
  page.locator('#jobs').fill('job_id,allocation_id,quote_id,line_id,quantity,status\nJ1,A1,Q1,L1,0.4,scheduled')
  page.locator('#run').click();assert page.locator('#over').inner_text()=='1'
  page.locator('#clear').click();assert page.evaluate('document.activeElement.id')=='quotes';assert page.locator('#export').is_disabled()
  page.locator('#sample').click();assert page.locator('#review').inner_text()=='6'
  assert page.evaluate('localStorage.length')==0
  assert not errors,errors
  print(label,'PASS sample, filter, download, stale-state invalidation, bad CSV, actual uploads, fractional split, overflow, reset and keyboard',flush=True)
  ctx.close()
 browser.close()
server.shutdown()
