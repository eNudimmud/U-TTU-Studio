import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

test.use({hasTouch:true});
const photo={name:'uttu.webp',mimeType:'image/webp',buffer:readFileSync('public/images/uttu-portrait.webp')};
// The named-reference library lives in My studio since the Tools page lost its composer.
async function openLibrary(page:Page){await page.locator('[data-library-references]').tap();await expect(page.locator('[data-refs-sheet]')).toBeVisible();}
async function createRef(page:Page,name:string,count=1,category='cast'){
  await page.locator('[data-refs-new]').tap();
  await page.locator('[data-ref-name]').fill(name);await page.locator('[data-ref-category]').selectOption(category);
  await page.locator('[data-ref-photos]').setInputFiles(Array.from({length:count},(_,i)=>({...photo,name:`uttu-${i}.webp`})));
  await page.locator('[data-ref-save]').tap();await expect(page.locator('[data-ref-editor]')).toHaveCount(0);
}
async function screenshot(page:Page,name:string){if(process.env.CREATION_SHOTS_DIR){mkdirSync(process.env.CREATION_SHOTS_DIR,{recursive:true});await page.screenshot({path:join(process.env.CREATION_SHOTS_DIR,name)});}}

test('bibliothèque personnelle : formulaire vierge, plus de sept fiches, recherche, filtres et persistance',async({page},info)=>{
  const paid:string[]=[];
  page.on('request',r=>{if(r.method()==='POST'&&/\/api\/(prompt|upload\/)/.test(r.url()))paid.push(r.url());});
  await page.goto('/mon-studio');await openLibrary(page);
  await expect(page.locator('[data-ref]')).toHaveCount(0);
  await expect(page.locator('[data-refs-capacity]')).toContainText('référence(s) enregistrée(s)');
  if(info.project.name==='mobile')await screenshot(page,'references-390x844.png');
  await page.locator('[data-refs-new]').tap();
  await expect(page.locator('[data-ref-name]')).toHaveValue('');
  await expect(page.locator('[data-ref-description]')).toHaveValue('');
  await expect(page.locator('[data-ref-editor] img')).toHaveCount(0);
  await expect(page.locator('[data-ref-save]')).toBeDisabled();
  if(info.project.name==='mobile')await screenshot(page,'creation-reference-390x844.png');
  for(const size of [{width:390,height:844},{width:844,height:390},{width:1024,height:600},{width:1280,height:800}]){
    await page.setViewportSize(size);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    expect(await page.locator('[data-refs-sheet]').evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(0);
    const small=await page.locator('[data-ref-editor]').evaluate(el=>[...el.querySelectorAll<HTMLElement>('button,input:not([hidden]),select,textarea')].filter(e=>e.getClientRects().length).filter(e=>e.getBoundingClientRect().width<44||e.getBoundingClientRect().height<44).map(e=>e.outerHTML));expect(small).toEqual([]);
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-ref-editor]').getByRole('button',{name:'Annuler',exact:true}).tap();
  const categories=['cast','decor','objet','style'];
  for(let i=1;i<=12;i++)await createRef(page,`Référence ${String(i).padStart(2,'0')}`,1,categories[(i-1)%4]);
  await expect(page.locator('[data-ref]')).toHaveCount(12);
  await page.locator('[data-ref-search]').fill('12');await expect(page.locator('[data-ref]')).toHaveCount(1);
  await page.locator('[data-ref-search]').fill('introuvable');await expect(page.locator('[data-ref]')).toHaveCount(0);await expect(page.locator('[data-refs-empty]')).toContainText('recherche');
  // Creating a new card is independent of both the current filter and its name.
  await createRef(page,'Référence 01');await expect(page.locator('[data-ref]')).toHaveCount(13);
  await page.locator('[data-refs-filter=style]').tap();await expect(page.locator('[data-ref]')).toHaveCount(3);
  await page.reload();await openLibrary(page);await expect(page.locator('[data-ref]')).toHaveCount(13);
  expect(paid).toEqual([]);
});

test('référence : modification, suppression confirmée et persistance des catégories',async({page})=>{
  await page.goto('/mon-studio');await openLibrary(page);await createRef(page,'Texture de cuivre',1,'style');
  await page.locator('[data-ref-menu]').first().tap();await page.locator('[data-ref-edit]').tap();await page.locator('[data-ref-name]').fill('Cuivre patiné');await page.locator('[data-ref-save]').tap();
  await expect(page.locator('[data-ref]')).toContainText('Cuivre patiné');
  await page.locator('[data-ref-menu]').first().tap();await page.locator('[data-ref-delete]').tap();await expect(page.getByRole('alertdialog')).toBeVisible();await page.getByRole('alertdialog').getByRole('button',{name:'Annuler'}).tap();await expect(page.locator('[data-ref]')).toHaveCount(1);
  await page.locator('[data-ref-menu]').first().tap();await page.locator('[data-ref-delete]').tap();await page.locator('[data-ref-delete-confirm]').tap();await expect(page.locator('[data-ref]')).toHaveCount(0);
  await page.reload();await openLibrary(page);await expect(page.locator('[data-ref]')).toHaveCount(0);
});
