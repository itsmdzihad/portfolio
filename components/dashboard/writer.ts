import {getSchema, type JSONContent} from '@tiptap/core';
import {MarkdownManager} from '@tiptap/markdown';
import {StarterKit} from '@tiptap/starter-kit';
import {TaskList,TaskItem} from '@tiptap/extension-list';
import {TableKit} from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import {Slice} from '@tiptap/pm/model';
import type {EditorView} from '@tiptap/pm/view';
import {formatText} from './desk';

export const writerExtensions=[
  StarterKit.configure({underline:false,link:{openOnClick:false,defaultProtocol:'https'}}),
  Image.configure({inline:true,HTMLAttributes:{referrerpolicy:'no-referrer'}}),
  TableKit,TaskList,TaskItem.configure({nested:true}),
];
const markdown=new MarkdownManager({extensions:writerExtensions});
const schema=getSchema(writerExtensions);

// Markdown is the persisted format. Keep pasted images valid both on their own
// line (a block in Markdown) and within paragraphs (inline in the editor).
export function parseBody(text:string):JSONContent {
  const doc=markdown.parse(text);
  if(!doc.content?.length)doc.content=[{type:'paragraph'}];
  function normalize(node:JSONContent){
    if(!node.content)return;
    const block=schema.nodes[node.type!]?.inlineContent===false;
    node.content=node.content.map(child=>{
      normalize(child);
      if(block&&child.type==='image')return {type:'paragraph',content:[child]};
      return child;
    });
  }
  normalize(doc);
  schema.nodeFromJSON(doc).check();
  return doc;
}
export function serializeBody(doc:JSONContent){return markdown.serialize(doc)}

export function looksLikeMarkdown(text:string){
  return /^ {0,3}(?:#{1,6}\s|>\s?|[-*+]\s|\d+[.)]\s|`{3}|~{3}|(?:[-*_]\s*){3,}$|\|.+\|)/m.test(text)
    || /\*\*[^*\n]+\*\*|~~[^~\n]+~~|`[^`\n]+`|\[[^\]\n]*\]\([^)\n]+\)|(?:^|\s)([_*]{1,2})\S[^\n]*?\1(?=\s|[.,!?:;]|$)/.test(text);
}
export function pasteMarkdown(view:EditorView,event:ClipboardEvent){
  const data=event.clipboardData;
  if(!data||view.state.selection.$from.parent.type.spec.code||data.getData('text/html').includes('data-pm-slice'))return false;
  const explicit=data.getData('text/markdown');
  const text=explicit||data.getData('text/plain');
  if(!text||(!explicit&&!looksLikeMarkdown(text)))return false;
  try{
    const doc=view.state.schema.nodeFromJSON(parseBody(text));
    const inline=doc.childCount===1&&doc.firstChild?.type.name==='paragraph';
    const slice=new Slice(inline?doc.firstChild!.content:doc.content,0,0);
    view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView());
    return true;
  }catch{
    // Preserve the literal clipboard text if the syntax isn't representable.
    view.dispatch(view.state.tr.insertText(text).scrollIntoView());
    return true;
  }
}

const delimiters={Bold:'**',Italic:'*',Strikethrough:'~~',Code:'`'};
const prefixes={Quote:'> ','Bullet list':'- ','Numbered list':'1. '};
export type Format=keyof typeof delimiters|keyof typeof prefixes|'Heading 2';
export function sourceFormat(body:string,from:number,to:number,tool:Format){
  const start=body.lastIndexOf('\n',from-1)+1;
  if(tool==='Heading 2'){
    const existing=/^(#{1,6}) /.exec(body.slice(start));
    if(existing){
      const old=existing[0];
      if(old==='## '){
        return {body:body.slice(0,start)+body.slice(start+old.length),from:Math.max(start,from-old.length),to:Math.max(start,to-old.length)};
      }
      const prefix='## ',delta=prefix.length-old.length;
      return {body:body.slice(0,start)+prefix+body.slice(start+old.length),from:Math.max(start,from+delta),to:Math.max(start,to+delta)};
    }
    const prefix='## ';
    return {body:body.slice(0,start)+prefix+body.slice(start),from:from+prefix.length,to:to+prefix.length};
  }
  if(tool in prefixes){
    const prefix=prefixes[tool as keyof typeof prefixes];
    const undo=body.startsWith(prefix,start);
    const delta=undo?-prefix.length:prefix.length;
    const next=body.slice(0,start)+(undo?body.slice(start+prefix.length):prefix+body.slice(start));
    return {body:next,from:Math.max(start,from+delta),to:Math.max(start,to+delta)};
  }
  const mark=delimiters[tool as keyof typeof delimiters];
  const n=mark.length;
  if(from>=n&&body.slice(from-n,from)===mark&&body.startsWith(mark,to)){
    return {body:body.slice(0,from-n)+body.slice(from,to)+body.slice(to+n),from:from-n,to:to-n};
  }
  if(to-from>=2*n&&body.startsWith(mark,from)&&body.slice(to-n,to)===mark){
    return {body:body.slice(0,from)+body.slice(from+n,to-n)+body.slice(to),from,to:to-2*n};
  }
  return {body:formatText(body,from,to,mark,mark),from:from+n,to:to+n};
}
