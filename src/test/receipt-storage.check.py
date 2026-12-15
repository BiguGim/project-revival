import asyncio,base64
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
OUT=Path("/tmp/browser/receipt-storage-regression")
OUT.mkdir(parents=True,exist_ok=True)
(OUT/'receipt.png').write_bytes(base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH1cAAAAASUVORK5CYII='))
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await signed_in_context(b,viewport={"width":1280,"height":1800});page=await c.new_page()
  try:
   await page.goto('http://localhost:8080/',wait_until='domcontentloaded');await expect(page.get_by_role('button',name='Novo pagamento',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Novo pagamento',exact=True).click()
   await page.get_by_label('Responsável (quem pagou)',exact=True).fill('Storage Check')
   await page.get_by_label('Valor (R$)',exact=True).fill('10,00')
   await page.get_by_label('Quem recebeu o valor?',exact=False).select_option(label='Flaviane')
   await page.get_by_label('Clique para anexar fotos ou arquivos',exact=False).set_input_files(str(OUT/'receipt.png'))
   async def failed(route): await route.fulfill(status=500,content_type='application/json',body='{"message":"Synthetic upload failure"}')
   pattern='**/storage/v1/object/comprovantes/**'
   await page.route(pattern,failed)
   await page.get_by_role('button',name='Registrar pagamento',exact=True).click()
   await expect(page.get_by_text('Não foi possível enviar o comprovante. Seus arquivos continuam selecionados; tente novamente.',exact=True)).to_be_visible()
   await expect(page.get_by_role('heading',name='Novo pagamento',exact=True)).to_be_visible()
   print('CHECK failed upload retains form and files')
   await page.unroute(pattern,failed)
   await page.get_by_role('button',name='Registrar pagamento',exact=True).click()
   await expect(page.get_by_role('heading',name='RECIBO DE PAGAMENTO',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Fechar',exact=True).click()
   row=page.get_by_role('listitem').filter(has_text='Storage Check')
   await expect(row.get_by_role('img',name='receipt.png',exact=True)).to_be_visible()
   await expect(row.get_by_role('img',name='receipt.png',exact=True)).to_have_js_property('naturalWidth',1)
   print('CHECK retry uploads receipt and signed image loads')
   page.on('dialog',lambda d:d.accept())
   await row.get_by_role('button',name='Excluir',exact=True).click();await expect(row).to_have_count(0)
   print('CHECK temporary payment and attachment removed')
  except Exception:
   print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(OUT/'failure.png'));raise
  await b.close()
asyncio.run(main())
