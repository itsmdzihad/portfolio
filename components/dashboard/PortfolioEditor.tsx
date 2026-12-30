"use client";
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Ellipsis,
  Check,
  Copy,
  Eye,
  EyeOff,
  Images,
  Layers,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { saveSite } from "@/actions/dashboard";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toaster";
import { PanelSkeleton } from "@/components/Loading";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SectionPreview } from './SectionPreview';
import { FieldLayout } from './FieldLayout';
import { PortfolioEntries, childSections, rowName } from './PortfolioEntries';
import type { SectionStatus } from './PortfolioNav';
import { readSession, storeSession, type Positions } from './portfolio-session';
import { restoreSiteDraft } from '@/modules/site/site.validation';
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { mediaUrl } from "@/modules/content/content.validation";
import type { Asset } from "@/modules/media/media.model";
import type { Site, Group, Field } from "@/modules/site/types";
import { imageSource } from "@/modules/site/templates";
import { grouped } from "@/modules/site/categories";
const MediaLibrary = lazy(() => import("./MediaLibrary").then((m) => ({ default: m.MediaLibrary })));
type Change =
  | { type: "field"; index: number; field: number; value: string }
  | { type: "visibility"; index: number }
  | { type: "duplicate" | "add" | "create" | "up" | "down" | "remove"; index: number };
export function editGroup(group: Group, change: Change): Group {
  const rows = group.rows.slice();
  const { index } = change;
  const row = rows[index];
  if (change.type === "field") {
    const end = change.field + (row.fields[change.field].inline?.length ?? 1);
    rows[index] = {
      ...row,
      fields: row.fields.map((field, i) =>
        i < change.field || i >= end ? field : { ...field, value: i === change.field ? change.value : "" },
      ),
    };
  } else if (change.type === "visibility") {
    if (rows[index]) rows[index] = { ...rows[index], hidden: !rows[index].hidden };
  } else if (group.repeatable) {
    switch (change.type) {
      case "create": {
        const base = group.templates[index];
        rows.push({template:base.template, fields:base.fields.map(field=>({...field,value:''}))});
        break;
      }
      case "add":
        rows.push(structuredClone(group.templates[index]));
        break;
      case "remove":
        rows.splice(index, 1);
        break;
      case "duplicate":
        rows.splice(index + 1, 0, structuredClone(row));
        break;
      case "up":
      case "down": {
        const target = index + (change.type === "up" ? -1 : 1);
        if (rows[target]) [rows[index], rows[target]] = [rows[target], row];
      }
    }
  }
  return { ...group, rows };
}
export function matchingGroups(groups: Group[], query: string) {
  const term = query.trim().toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(term);
  return groups.filter(
    (g) =>
      matches(g.label) ||
      g.rows.some((row) =>
        row.fields.some((f) => matches(f.label) || matches(f.value)),
      ),
  );
}
function ImagePicker({
  select,
}: {
  select: (url: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Images />
          Media library
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
        <DialogTitle>Choose an image</DialogTitle>
        <DialogDescription>
          To upload more images, close this picker and open Media library in the
          sidebar. Your edits will stay here.
        </DialogDescription>
        {open && (
          <Suspense fallback={<PanelSkeleton panel="media" />}>
            <MediaLibrary
              kind="image"
              onSelect={(file) => {
                select(mediaUrl(file._id));
                setOpen(false);
              }}
            />
          </Suspense>
        )}
      </DialogContent>
    </Dialog>
  );
}
function FieldEditor({
  field,
  update,
}: {
  field: Field;
  update: (value: string) => void;
}) {
  const id = useId();
  const [failed, setFailed] = useState("");
  const { value, label, kind } = field;
  const image = kind === "image";
  const preview =
    /^(?:https:\/\/|\/(?![\/\\]))/i.test(value) && failed !== value;
  return (
    <div className="space-y-2 min-w-0">
      <Label htmlFor={id} className="break-words leading-5">
        {label}
      </Label>
      {image ? (
        <details className="focus-url">
          <summary>Image URL</summary>
          <Input id={id} type="text" inputMode="url" maxLength={5000} value={value} onChange={e=>update(e.target.value)} placeholder="/assets/image.jpg or https://…"/>
        </details>
      ) : kind === "text" && /description|detail|biography|heading/i.test(label) ? (
        <Textarea
          className="min-h-10 max-h-64"
          id={id}
          rows={3}
          maxLength={5000}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={kind === "email" ? "email" : "text"}
          inputMode={kind === "email" ? "email" : kind === 'url' ? 'url' : 'text'}
          spellCheck={kind==='text'}
          maxLength={5000}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      )}
      {field.inline && <p className="text-xs text-muted-foreground">Use **bold** for emphasis.</p>}
      {image && (
        <div className="flex gap-3 flex-wrap items-center">
          {preview ? (
            <img
              key={value}
              loading="lazy"
              referrerPolicy="no-referrer"
              src={imageSource(value)}
              onError={() => setFailed(value)}
              alt={`${label} preview`}
              className="rounded-md border bg-muted w-24 h-16 object-contain"
            />
          ) : (
            value && (
              <span className="text-xs text-muted-foreground">
                Preview unavailable
              </span>
            )
          )}
          <ImagePicker select={update} />
        </div>
      )}
    </div>
  );
}
function AddFromTemplate({
  group,
  add,
}: {
  group: Group;
  add: (index: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const [open,setOpen]=useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="ghost" size="icon-sm" disabled={group.rows.length>=60} aria-label="Add from template" title="Add from template"><Layers/></Button></DialogTrigger>
      <DialogContent><DialogTitle>Add from template</DialogTitle>
      <DialogDescription>Start with an existing layout, then replace the sample content.</DialogDescription>
      {group.templates.length > 1 && (
        <select
          className="min-w-0 max-w-full flex-1 rounded-md border bg-background text-sm h-9 px-2"
          aria-label="Starting template"
          value={index}
          onChange={(e) => setIndex(Number(e.target.value))}
        >
          {group.templates.map((row, i) => (
            <option key={i} value={i}>
              {i + 1}. {rowName(row)}
            </option>
          ))}
        </select>
      )}
      <Button
        variant="outline"
        disabled={!group.templates.length}
        onClick={() => {add(index);setOpen(false)}}
      >
        <Plus />
        Add item
      </Button>
      </DialogContent>
    </Dialog>
  );
}
type Props = {
  target?: {id:string};
  section?: string;
  onSectionChange?: (id: string) => void;
  onSaved?: (site:Site)=>void;
  onStatus?: (status:Record<string,SectionStatus>)=>void;
  initialSite: Site;
  files?: Asset[];
  active?: boolean;
  onDirty: (dirty: boolean) => void;
};
export function PortfolioEditor({
  target,
  section,
  onSectionChange,
  onSaved,
  onStatus,
  initialSite,
  active = true,
  onDirty,
}: Props) {
  const [saved, setSaved] = useState(initialSite);
  const [draft, setDraft] = useState(initialSite);
  const [query, search] = useState("");
  const [selected, select] = useState(section ?? initialSite.groups[0]?.id);
  const [positions,setPositions]=useState<Positions>({});
  const [ready,setReady]=useState(false);
  const [local,setLocal]=useState(false);
  const form=useRef<HTMLFieldSetElement>(null);
  const focusNew=useRef(false);
  function expand(index:number,id=selected){setPositions(prev=>({...prev,[id]:index}))}
  const [picker,setPicker]=useState(false);
  const [preview,setPreview]=useState(false);
  const [decision,setDecision]=useState<'discard'|'remove'|null>(null);
  useEffect(()=>{
    setDecision(null);
    const next=section??draft.groups[0]?.id;
    if(next&&draft.groups.some(g=>g.id===next)&&next!==selected){
      select(next);search("");setPicker(false);setPreview(false);
    }
  },[section]);
  useEffect(()=>{if(target){select(target.id);search("");setPreview(false)}},[target]);
  const [busy, lock] = useState(false);
  const [error, setError] = useState("");
  const groups=draft.groups;
  const changed=groups.filter((group,i)=>group!==saved.groups[i]&&JSON.stringify(group)!==JSON.stringify(saved.groups[i]));
  const dirty=changed.length>0;
  const current=groups.find(g=>g.id===selected)??groups[0];
  const index=Math.min(positions[current?.id]??0,Math.max(0,(current?.rows.length??0)-1));
  const status=JSON.stringify(Object.fromEntries(groups.map(g=>[g.id,{
    changed:changed.includes(g),hidden:g.hidden,count:g.repeatable?g.rows.length:undefined,
  }])));
  useEffect(()=>{onStatus?.(JSON.parse(status))},[onStatus,status]);
  useEffect(()=>{
    try{
      const session=readSession(initialSite);
      if(session){
        if(session.draft){
          setDraft(restoreSiteDraft(session.draft,initialSite));
          toast({title:'Draft restored',description:'Your changes are not public yet.',tone:'info'});
        }
        setPositions(session.positions);
      }
    }catch{setError('Could not restore this tab’s draft. Showing the published version.')}
    setReady(true);
  },[initialSite]);
  useEffect(()=>{
    if(!ready)return;
    try{storeSession(draft,positions,dirty);setLocal(true)}catch{setLocal(false)}
  },[ready,draft,positions,dirty]);
  useEffect(()=>{
    if(!focusNew.current)return;
    focusNew.current=false;
    const first=form.current?.querySelector<HTMLElement>('.focus-fields :is(input,textarea):not(details *),.focus-fields button[data-slot=button]');
    first?.focus({preventScroll:true});
    first?.scrollIntoView({block:'nearest'});
  },[current?.id,index,current?.rows.length]);
  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirty]);
  if (!active||!current) return null;
  const families=grouped(groups);
  const matches=matchingGroups(groups,query);
  const row=current.rows[index];
  function choose(id: string,item?:number) {
    if(item!==undefined)expand(item,id);
    setPicker(false);search('');setPreview(false);
    select(id);
    onSectionChange?.(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function update(group: Group) {
    select(group.id);
    if (query && !matchingGroups([group], query).length) search("");
    setDraft({
      ...draft,
      groups: draft.groups.map((g) => (g.id === group.id ? group : g)),
    });
    setError("");
  }
  function change(action: Change) {
    if(action.type==='duplicate')expand(action.index+1);
    if(action.type==='add')expand(current.rows.length);
    if(action.type==='remove')expand(Math.max(0,action.index-1));
    if(action.type==='up'||action.type==='down')expand(action.index+(action.type==='up'?-1:1));
    update(editGroup(current, action));
  }
  function entries(group:Group){
    const here=group.id===current.id;
    return <PortfolioEntries key={group.id} group={group} active={here?index:undefined}
      select={i=>here?expand(i):choose(group.id,i)}
      create={()=>{
        focusNew.current=true;
        update(editGroup(group,{type:'create',index:0}));
        choose(group.id,group.rows.length);
      }}>
      {here&&group.templates.length>1&&!['jobs','education'].includes(group.id)&&
        <AddFromTemplate group={group} add={index=>change({type:'add',index})}/>}
    </PortfolioEntries>;
  }
  function discard() {
    setDecision(null);
    setDraft(saved);
    setPositions({});
    setError("");
    toast({ title: "Changes discarded", tone: "info" });
  }
  async function save() {
    for(const group of groups){
      if(!group.repeatable||!changed.includes(group))continue;
      const empty=group.rows.findIndex(row=>!row.fields.some(field=>field.value.trim()));
      if(empty!==-1){choose(group.id,empty);setError(`Fill in or remove the empty entry in ${group.label} before saving.`);return}
    }
    lock(true);
    setError("");
    try {
      const result = await saveSite(draft);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setSaved(result.data);
      onSaved?.(result.data);
      setDraft(result.data);
      toast({
        title: "Portfolio saved",
        description: "Your changes are now live on the portfolio.",
        tone: "success",
      });
    } catch {
      setError("Could not save. Your edits are still here. Try again.");
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <div className="focus-tools">
        <h1 className="sr-only">Portfolio editor</h1>
        <div className="focus-tools-main">
          <div className="focus-switcher">
              <select
                aria-label="Select section"
                className="focus-section"
                value={current.id}
                onChange={(e) => choose(e.target.value)}
              >
                {families.map(([name,items])=><optgroup key={name} label={name}>{items.map((g) => (
                  <option key={g.id} value={g.id} aria-current={g===current?'true':undefined}>
                    {g.label}
                    {g.hidden ? " (hidden)" : ""}
                    {changed.includes(g)?' •':''}
                  </option>
                ))}</optgroup>)}
              </select>
            <Dialog open={picker} onOpenChange={v=>{setPicker(v);search('')}}>
              <DialogTrigger asChild><Button size="icon" variant="ghost" title="Search sections" aria-label="Search sections"><Search/></Button></DialogTrigger>
              <DialogContent aria-describedby={undefined}>
                <DialogTitle>Find a section</DialogTitle>
                <Input autoFocus type="search" aria-label="Search sections" placeholder="Search sections or their content" value={query} onChange={e=>search(e.target.value)}/>
                <div className="max-h-[50dvh] overflow-auto">
                  {!matches.length&&<p>No matching sections.</p>}
                  {grouped(matches).map(([name,items])=><div key={name}><p className="studio-kicker">{name}</p>
                    {items.map(g=><Button variant="ghost" key={g.id} className="justify-start w-full" onClick={()=>{
                      const term=query.trim().toLowerCase();
                      const n=term?g.rows.findIndex(r=>r.fields.some(f=>f.value.toLowerCase().includes(term))):-1;
                      choose(g.id,n>=0?n:undefined);
                    }}>{g.label}{changed.includes(g)&&' •'}{current===g&&<Check className="ml-auto"/>}</Button>)}
                  </div>)}
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="focus-actions">
            <Button className="focus-mobile" variant="outline" onClick={()=>setPreview(!preview)}>{preview?'Edit':'Preview'}</Button>
            <span role="status" className="text-xs text-muted-foreground">{busy?<span className="studio-loading-status inline-flex"><Spinner size={13}/>Saving…</span>:dirty?local?'Draft in this tab':'Unsaved':'Saved'}</span>
            {dirty&&<Button variant="ghost" disabled={busy} onClick={()=>setDecision('discard')}>Discard</Button>}
            <Button disabled={!dirty||busy} aria-busy={busy||undefined} onClick={save} title="Publish all changes">{busy?<Spinner size={15}/>:<Save/>}Save changes</Button>
          </div>
        </div>
        {error&&<p role="alert" className="mt-2 text-destructive">{error}</p>}
      </div>
      <div className="focus-layout" data-show={preview?'preview':'edit'}>
          <fieldset ref={form} disabled={busy} key={current.id} className="focus-card">
            <div className="focus-heading">
              <h2>{families.find(([,items])=>items.includes(current))?.[0]} <span>/</span> {current.repeatable?'Entries':'Section details'}</h2>
              <Button variant="ghost" size="sm" aria-label={current.hidden?'Show section':'Hide section'} title={current.hidden?'Show section':'Hide section'} onClick={()=>update({...current,hidden:!current.hidden})}>
                {current.hidden?<><EyeOff/>Hidden</>:<><Eye/>Visible</>}
              </Button>
            </div>
            {current.repeatable&&entries(current)}
            {childSections[current.id]?.map(id=>{
              const part=groups.find(g=>g.id===id);
              return part&&entries(part);
            })}
            {current.repeatable&&row&&<div className="focus-items">
              <h3>Editing {index+1} of {current.rows.length}</h3>
              {row&&<Button variant="ghost" size="icon-sm" aria-label={row.hidden?'Show item':'Hide item'} title={row.hidden?'Show item':'Hide item'} aria-pressed={!row.hidden} onClick={()=>change({type:'visibility',index})}>{row.hidden?<EyeOff/>:<Eye/>}</Button>}
              {row&&<details className="focus-more" key={index} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}} onKeyDown={e=>{if(e.key==='Escape')e.currentTarget.open=false}}>
                <summary aria-label="Item actions"><Ellipsis size={17}/></summary>
                <div>
                      {(
                        [
                          ["up", "Move up", ArrowUp],
                          ["down", "Move down", ArrowDown],
                          ["duplicate", "Duplicate", Copy],
                          ["remove", "Remove", Trash2],
                        ] as const
                      ).map(([type, title, Icon]) => (
                        <Button
                          key={type}
                          variant="ghost"
                          size="sm"
                          aria-label={`${title} item ${index + 1}`}
                          title={title}
                          disabled={
                            (type === "up" && !index) ||
                            (type === "duplicate" && current.rows.length >= 60) ||
                            (type === "down" &&
                              index === current.rows.length - 1)
                          }
                          className={
                            type === "remove" ? "hover:text-destructive" : ""
                          }
                          onClick={(event) => {
                            const menu=event.currentTarget.closest('details');
                            menu?.querySelector('summary')?.focus({preventScroll:true});
                            menu?.removeAttribute('open');
                            if(type==='remove')setDecision('remove');
                            else change({type,index});
                          }}
                        >
                          <Icon />{title}
                        </Button>
                      ))}
                </div>
              </details>}
            </div>}
            {row&&<FieldLayout key={`${current.id}-${index}-${row.template}`} row={row} group={current.id} render={(field,i)=><FieldEditor key={i} field={field} update={value=>change({type:'field',index,field:i,value})}/>}/>}
          </fieldset>
          <SectionPreview site={draft} group={current} index={index}/>
      </div>
      {decision==='discard'&&<ConfirmDialog kind="discard" title="Discard portfolio changes?"
        description="All sections will return to their last saved version. Your unsaved edits will be lost."
        cancelLabel="Keep editing" confirmLabel="Discard changes" onCancel={()=>setDecision(null)} onConfirm={discard}/>}
      {decision==='remove'&&row&&<ConfirmDialog kind="delete" title="Remove item?"
        description={`Remove “${rowName(row)}” from ${current.label}? This won’t change your public site until you save.`}
        confirmLabel="Remove item" onCancel={()=>setDecision(null)} onConfirm={()=>{setDecision(null);change({type:'remove',index})}}/>}
    </>
  );
}
