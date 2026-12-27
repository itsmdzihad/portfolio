import test from 'node:test';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {defaults,renderSection,findGroup,galleryData} from '@/modules/site/templates';
test('gallery edits reach the viewer, including when the footer is hidden',()=>{
 const site=defaults();findGroup(site,'footer').hidden=true;
 const gallery=findGroup(site,'transport');gallery.rows.reverse();
 assert.equal(galleryData(site).transport.images[0].src,gallery.rows[0].fields[0].value);
 assert.match(renderToStaticMarkup(renderSection('footer',site)),/galleryModal/);
 gallery.hidden=true;assert.equal(galleryData(site).transport.images.length,0);
});
test('duplicating a work card does not duplicate DOM identifiers',()=>{
 const site=defaults(),cards=findGroup(site,'cases');
 cards.rows.push(structuredClone(cards.rows[2]));
 const html=renderToStaticMarkup(renderSection('work',site));
 assert.equal(html.match(/id="proctor-case"/g)?.length,1);
});
test('hidden repeatable rows stay out of public sections and galleries',()=>{
 const site=defaults(),cards=findGroup(site,'cases');
 assert.equal((renderToStaticMarkup(renderSection('work',site)).match(/class="case-card/g)||[]).length,4);
 cards.rows[1].hidden=true;
 assert.equal((renderToStaticMarkup(renderSection('work',site)).match(/class="case-card/g)||[]).length,3);
 const gallery=findGroup(site,'terraignis'),total=gallery.rows.length;
 gallery.rows[0].hidden=true;
 assert.equal(galleryData(site).terraignis.images.length,total-1);
 const certs=findGroup(site,'credentials'),all=certs.rows.length;
 certs.rows[0].hidden=true;
 assert.equal((renderToStaticMarkup(renderSection('certificates',site)).match(/cert-card reveal/g)||[]).length,all-1);
 const hero=findGroup(site,'hero');hero.rows[0].hidden=true;
 assert.equal(renderSection('hero',site),null);
});
test('profile and repeatable certificates render edited values without modifying defaults',()=>{
 const site=defaults();const hero=site.groups.find(g=>g.id==='hero')!;
 hero.rows[0].fields[0].value='বাংলা <script>';
 assert.match(renderToStaticMarkup(renderSection('hero',site)),/বাংলা &lt;script&gt;/);
 const cert=site.groups.find(g=>g.id==='credentials')!;
 cert.rows=[cert.rows[0]];
 assert.equal(renderToStaticMarkup(renderSection('certificates',site)).match(/cert-card reveal/g)?.length,1);
 cert.hidden=true;assert.doesNotMatch(renderToStaticMarkup(renderSection('certificates',site)),/cert-card reveal/);
 assert.match(renderToStaticMarkup(renderSection('hero',defaults())),/Md Kawsar/);
});
