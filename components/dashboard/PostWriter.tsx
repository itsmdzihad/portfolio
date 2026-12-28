"use client";
import {useDeferredValue,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {EditorContent,useEditor,useEditorState,type Editor} from '@tiptap/react';
import Placeholder from '@tiptap/extension-placeholder';
import {Bold,Code2,Eye,FileCode2,Heading2,ImagePlus,Italic,Link2,List,ListOrdered,Paperclip,PencilLine,Quote,Redo2,Strikethrough,Undo2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {Dialog,DialogContent,DialogTitle} from '@/components/ui/dialog';
import {Story} from '@/components/blog/Story';
import {PostDetail} from '@/components/blog/PostDetail';
import type {AuthorProfile} from '@/components/blog/PostArticle';
import {postHasVideo} from '@/components/blog/video';
import type {Post,PostInput} from '@/modules/content/content.validation';
import {fromDateTimeLocal,toDateTimeLocal} from './datetime';
import {parseBody,pasteMarkdown,serializeBody,sourceFormat,writerExtensions,type Format} from './writer';

const modes=[['Live',PencilLine],['Markdown',FileCode2],['Preview',Eye]] as const;
type Mode=typeof modes[number][0];
type WriterPost=PostInput & Partial<Pick<Post,'_id'|'version'|'createdAt'|'updatedAt'>>;
type Props={
  post:WriterPost;
  change:(value:PostInput)=>void;
  busy:boolean;
  media:ReactNode;
  chooseImage:(insert:(src:string,name:string)=>void)=>void;
  initialMode?:'live'|'preview';
  profile?:AuthorProfile|null;
};
const extensions=[...writerExtensions,Placeholder.configure({placeholder:'Start writing, or paste Markdown…'})];
const editorProps={
  attributes:{class:'story writer-document',role:'textbox','aria-label':'Post body','aria-multiline':'true',spellcheck:'true'},
  handlePaste:pasteMarkdown,
};
const tools=[
  ['Heading 2',Heading2,'heading'],['Bold',Bold,'bold'],['Italic',Italic,'italic'],['Strikethrough',Strikethrough,'strike'],
  ['Bullet list',List,'bulletList'],['Numbered list',ListOrdered,'orderedList'],['Quote',Quote,'blockquote'],['Code',Code2,'code'],
] as const;
function formatLive(editor:Editor,tool:Format){
  const scroller=editor.view.dom.parentElement;
  const inner=scroller?.scrollTop??0;
  const x=window.scrollX,y=window.scrollY;
  const restore=()=>{
    if(scroller&&scroller.scrollTop!==inner)scroller.scrollTop=inner;
    if(window.scrollX!==x||window.scrollY!==y)window.scrollTo(x,y);
  };
  // Tiptap's delayed focus may restore focus on the next frame, so keep the
  // viewport pinned both immediately and after that frame.
  const chain=editor.chain().focus(null,{scrollIntoView:false});
  let applied=false;
  switch(tool){
    case 'Heading 2':applied=chain.toggleHeading({level:2}).run();break;
    case 'Bold':applied=chain.toggleBold().run();break;
    case 'Italic':applied=chain.toggleItalic().run();break;
    case 'Strikethrough':applied=chain.toggleStrike().run();break;
    case 'Bullet list':applied=chain.toggleBulletList().run();break;
    case 'Numbered list':applied=chain.toggleOrderedList().run();break;
    case 'Quote':applied=chain.toggleBlockquote().run();break;
    case 'Code':applied=chain.toggleCode().run();break;
  }
  restore();requestAnimationFrame(restore);
  return applied;
}
function initialContent(text:string){
  try{return parseBody(text)}catch{return null}
}

export default function PostWriter({post,change,busy,media,chooseImage,initialMode='live',profile=null}:Props){
  const [initial]=useState(()=>initialContent(post.body));
  const [mode,setMode]=useState<Mode>(()=>initialMode==='preview'?'Preview':initial?'Live':'Markdown');
  const [warning,warn]=useState(!initial);
  const [showMedia,show]=useState(false);
  const [link,setLink]=useState<string|null>(null);
  const source=useRef<HTMLTextAreaElement>(null);
  const side=useRef<HTMLDivElement>(null);
  const pending=useRef<{from:number;to:number;top:number;x:number;y:number}|null>(null);
  const lastLive=useRef(initial?post.body:null);
  const preview=useDeferredValue(post.body);
  const live=mode==='Live';
  const editor=useEditor({
    immediatelyRender:false,extensions,editorProps,content:initial??'',
    onUpdate:({editor})=>{
      const body=serializeBody(editor.getJSON());
      lastLive.current=body;
      change({...post,body});
    },
  });
  const active=useEditorState({editor,selector:({editor:e})=>e&&({
    formats:tools.map(([, ,mark])=>mark==='heading'?e.isActive(mark,{level:2}):e.isActive(mark)),
    link:e.isActive('link'),undo:e.can().undo(),redo:e.can().redo(),
  })});
  useEffect(()=>{if(editor)editor.setEditable(!busy,false)},[editor,busy]);

  function switchMode(next:Mode){
    // Never round-trip the stored source just for looking at another tab.
    if(next==='Live'&&lastLive.current!==post.body){
      const doc=initialContent(post.body);
      if(!doc||!editor){warn(true);setMode('Markdown');return}
      editor.commands.setContent(doc,{emitUpdate:false});
      lastLive.current=post.body;
    }
    warn(false);setMode(next);
  }
  function syncScroll(){
    const el=source.current,target=side.current;
    if(!el||!target)return;
    target.scrollTop=el.scrollTop/Math.max(1,el.scrollHeight-el.clientHeight)*(target.scrollHeight-target.clientHeight);
  }
  useLayoutEffect(()=>{if(mode==='Markdown')syncScroll()},[preview,mode]);
  useLayoutEffect(()=>{
    const el=source.current,selection=pending.current;
    if(!el||!selection)return;
    pending.current=null;
    const restore=()=>{
      if(el.scrollTop!==selection.top)el.scrollTop=selection.top;
      if(window.scrollX!==selection.x||window.scrollY!==selection.y)window.scrollTo(selection.x,selection.y);
    };
    el.focus({preventScroll:true});
    el.setSelectionRange(selection.from,selection.to);
    restore();requestAnimationFrame(restore);
  },[post.body]);
  function replaceSource(next:{body:string;from:number;to:number}){
    if(!source.current)return;
    pending.current={...next,top:source.current.scrollTop,x:window.scrollX,y:window.scrollY};
    change({...post,body:next.body});
  }
  function format(tool:Format){
    if(live&&editor)formatLive(editor,tool);
    else if(source.current)replaceSource(sourceFormat(post.body,source.current.selectionStart,source.current.selectionEnd,tool));
  }
  function insertSource(text:string){
    const el=source.current;if(!el)return;
    const from=el.selectionStart+text.length;
    replaceSource({body:post.body.slice(0,el.selectionStart)+text+post.body.slice(el.selectionEnd),from,to:from});
  }
  function selectedText(){
    if(live&&editor){
      const {from,to}=editor.state.selection;
      return editor.state.doc.textBetween(from,to,' ');
    }
    const el=source.current;
    return el?post.body.slice(el.selectionStart,el.selectionEnd):'';
  }
  function image(){
    const selection=selectedText();
    chooseImage((src,name)=>{
      const alt=(selection||name).replace(/[\[\]\n\\]/g,' ');
      if(live&&editor)editor.chain().focus(null,{scrollIntoView:false}).setImage({src,alt}).run();
      else insertSource(`\n\n![${alt}](${src})\n\n`);
    });
  }
  function openLink(){setLink(live?editor?.getAttributes('link').href??'':'')}
  const href=link?.trim()??'';
  const validLink=/^(https?:\/\/|mailto:|\/(?!\/)|#)\S+$/i.test(href);
  function applyLink(){
    if(!validLink)return;
    if(!live)insertSource(`[${selectedText()||href}](${href})`);
    else if(editor){
      const chain=editor.chain().focus(null,{scrollIntoView:false});
      if(editor.state.selection.empty&&!editor.isActive('link')){
        chain.insertContent({type:'text',text:href,marks:[{type:'link',attrs:{href}}]}).run();
      }else chain.extendMarkRange('link').setLink({href}).run();
    }
    setLink(null);
  }
  const words=(live&&editor?editor.getText():post.body).trim().split(/\s+/).filter(Boolean).length;
  const attachments=Number(!!post.cover)+Number(postHasVideo(post));
  const hasPreview=Boolean(post.title.trim()||post.body.trim()||post.cover||postHasVideo(post));
  return <Tabs className="writer" value={mode} onValueChange={next=>switchMode(next as Mode)} activationMode="manual" onKeyDown={e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&mode!=='Preview'&&link===null){e.stopPropagation();e.preventDefault();openLink()}
  }}>
    <div className="writer-modes">
      <TabsList aria-label="Writing mode">{modes.map(([name,Icon])=><TabsTrigger key={name} value={name}><Icon/>{name}</TabsTrigger>)}</TabsList>
      <Button type="button" size="sm" variant="ghost" aria-expanded={showMedia} aria-controls="writer-media" aria-label="Cover & video" title="Cover & video" onClick={()=>show(!showMedia)}>
        <Paperclip/><span>Cover & video</span>{attachments>0&&<b>{attachments}</b>}
      </Button>
    </div>
    {showMedia&&<div id="writer-media" className="writer-media">{media}</div>}
    <Input required id="title" aria-label="Title" maxLength={180} className="writer-title" placeholder="Give your post a title" value={post.title}
      onInvalid={()=>setMode('Live')} onChange={e=>change({...post,title:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(live)editor?.commands.focus();else source.current?.focus()}}}/>
    <div className="writer-schedule">
      <label htmlFor="publishedAt">Publish date &amp; time</label>
      <Input id="publishedAt" type="datetime-local" value={toDateTimeLocal(post.publishedAt)} onChange={e=>change({...post,publishedAt:fromDateTimeLocal(e.target.value)})}/>
      <span>Shown on the blog and used for ordering. Blank uses the last updated time.</span>
    </div>
    {warning&&<p role="alert">This formatting cannot be opened in Live. Your Markdown is intact.</p>}
    {mode!=='Preview'&&<div className="writer-toolbar" role="group" aria-label="Formatting" onMouseDown={e=>e.preventDefault()}>
      {tools.map(([name,Icon],i)=><Button key={name} type="button" variant="ghost" size="icon-sm" aria-label={name} aria-pressed={live?!!active?.formats[i]:undefined} title={name} onClick={()=>format(name)}><Icon/></Button>)}
      <Button type="button" aria-label="Link" title="Link (Ctrl/⌘ K)" aria-pressed={live?!!active?.link:undefined} variant="ghost" size="icon-sm" onClick={openLink}><Link2/></Button>
      <Button type="button" aria-label="Image" title="Insert image" variant="ghost" size="sm" onClick={image}><ImagePlus/><span>Image</span></Button>
      {live&&<div className="writer-history">
        <Button type="button" aria-label="Undo" title="Undo" disabled={!active?.undo} size="icon-sm" variant="ghost" onClick={()=>editor?.chain().focus(null,{scrollIntoView:false}).undo().run()}><Undo2/></Button>
        <Button type="button" aria-label="Redo" title="Redo" disabled={!active?.redo} size="icon-sm" variant="ghost" onClick={()=>editor?.chain().focus(null,{scrollIntoView:false}).redo().run()}><Redo2/></Button>
      </div>}
    </div>}
    <TabsContent value="Live" forceMount hidden={!live} className="writer-panel">
      <EditorContent className="writer-scroll" editor={editor}/>
    </TabsContent>
    <TabsContent value="Markdown" className="writer-panel">
      <div className="writer-split">
        <div><label htmlFor="body-source">Raw Markdown</label>
          <Textarea className="writer-source" id="body-source" ref={source} value={post.body} maxLength={100000} spellCheck={false} placeholder="Paste or write Markdown…" onScroll={syncScroll} onChange={e=>change({...post,body:e.target.value})}
            onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&['b','i'].includes(e.key.toLowerCase())){e.preventDefault();format(e.key.toLowerCase()==='b'?'Bold':'Italic')}}}/>
        </div>
        <section aria-label="Markdown preview"><span>Live preview</span><div ref={side} className="writer-rendered">
          {preview?<Story body={preview} cover="" alt="" video=""/>:<p>Formatted text will appear here.</p>}
        </div></section>
      </div>
    </TabsContent>
    <TabsContent value="Preview" className="writer-panel"><div className="writer-reading writer-post-preview">
      {hasPreview?<PostDetail post={post} profile={profile}/>:<p>Start writing to preview your post.</p>}
    </div></TabsContent>
    <div className="writer-foot">
      <span>{words.toLocaleString('en-US')} {words===1?'word':'words'}{words>0&&` · ${Math.ceil(words/220)} min read`}</span>
      {post.body.length>100000?<strong role="alert">Over 100,000 characters</strong>:<span>{live?'Markdown paste supported':mode==='Markdown'?'Source & preview':'Reader view'}</span>}
    </div>
    <Dialog open={link!==null} onOpenChange={open=>{if(!open)setLink(null)}}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{live&&active?.link?'Edit link':'Insert link'}</DialogTitle>
        <Input aria-label="Link URL" autoFocus placeholder="https://example.com" value={link??''} onChange={e=>setLink(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();applyLink()}}}/>
        {href&&!validLink&&<p className="text-sm text-muted-foreground">Use a web address, mailto:, a local path or #anchor.</p>}
        <div className="flex justify-end gap-2">{live&&active?.link&&<Button type="button" variant="ghost" onClick={()=>{editor?.chain().focus(null,{scrollIntoView:false}).extendMarkRange('link').unsetLink().run();setLink(null)}}>Remove link</Button>}
        <Button type="button" disabled={!validLink} onClick={applyLink}>Apply link</Button></div>
      </DialogContent>
    </Dialog>
  </Tabs>;
}
