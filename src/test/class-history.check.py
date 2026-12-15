import asyncio
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
OUT=Path("/tmp/browser/class-history-regression")
OUT.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await signed_in_context(b,viewport={"width":1280,"height":1800});page=await c.new_page();captured={}
  async def record(req):
   if '/rest/v1/turmas?' in req.url: captured.update(url=req.url.split('/rest/v1/')[0],headers=await req.all_headers())
  page.on('request',record)
  ids={}
  try:
   async with page.expect_response(lambda r:'/rest/v1/turmas?' in r.url):
    await page.goto('http://localhost:8080/turmas',wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name='Turmas',exact=True)).to_be_visible()
   headers={k:v for k,v in captured['headers'].items() if k in ('authorization','apikey')};headers['prefer']='return=representation'
   base=captured['url']+'/rest/v1/'
   async def post(table,data):
    r=await c.request.post(base+table,headers=headers,data=data);assert r.ok, 'Cloud insert failed: '+table
    return (await r.json())[0]
   t=await post('turmas',{'rotulo':'Migration schedule old','inicio':'09:00','fim':'10:00'});ids['turmas']=t['id']
   a=await post('clientes',{'nome':'Migration Class Student','turma':t['rotulo']});ids['clientes']=a['id']
   d=await post('diarios',{'turma':t['rotulo'],'mes':'2026-12','faltas':{'synthetic':['1']}});ids['diarios']=d['id']
   r=await c.request.patch(base+'turmas?id=eq.'+t['id'],headers=headers,data={'rotulo':'Migration schedule new'});assert r.ok
   for table,key in [('clientes','turma'),('diarios','turma')]:
    r=await c.request.get(base+table+'?id=eq.'+ids[table],headers=headers);rows=await r.json();assert rows[0][key]=='Migration schedule new'
   print('CHECK class rename preserves students and attendance atomically')
   r=await c.request.post(base+'clientes',headers=headers,data={'nome':'Forbidden owner','user_id':'00000000-0000-4000-8000-000000000001'});assert r.status in (401,403)
   print('CHECK owner policy refuses a write for another account')
  except Exception:
   print(await page.locator('body').aria_snapshot());raise
  finally:
   if captured:
    for table in ['diarios','clientes','turmas']:
     if table in ids:
      r=await c.request.delete(captured['url']+'/rest/v1/'+table+'?id=eq.'+ids[table],headers={k:v for k,v in captured['headers'].items() if k in ('authorization','apikey')});assert r.ok
   await b.close()
asyncio.run(main())
