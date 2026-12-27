"use client";
import { useEffect, useId, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Ellipsis,
  Check,
  Copy,
  Eye,
  EyeOff,
  Images,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { saveSite } from "@/actions/dashboard";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SectionPreview } from './SectionPreview';
import { FieldLayout } from './FieldLayout';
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
import type { Site, Group, Row, Field } from "@/modules/site/types";
import { imageSource } from "@/modules/site/templates";
import { grouped } from "@/modules/site/categories";
type Change =
  | { type: "field"; index: number; field: number; value: string }
  | { type: "visibility"; index: number }
  | { type: "duplicate" | "add" | "up" | "down" | "remove"; index: number };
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
  files,
  select,
}: {
  files: Asset[];
  select: (url: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, search] = useState("");
  const images = files.filter(
    (file) =>
      file.kind === "image" &&
      file.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        search("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Images />
          Media library
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogTitle>Choose an image</DialogTitle>
        <DialogDescription>
          To upload more images, open Media library in the sidebar. Your edits
          will stay here.
        </DialogDescription>
        <Input
          type="search"
          aria-label="Search images"
          placeholder="Search images"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {images.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {images.map((file) => (
              <button
                key={file._id}
                className="min-w-0 rounded-lg border p-1 hover:border-primary"
                title={file.name}
                onClick={() => {
                  select(mediaUrl(file._id));
                  setOpen(false);
                }}
              >
                <img
                  loading="lazy"
                  className="aspect-square w-full object-cover rounded-md bg-muted"
                  alt=""
                  src={mediaUrl(file._id)}
                />
                <span className="block text-xs truncate p-1">{file.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {query ? "No matching images." : "No images in the library yet."}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
function FieldEditor({
  field,
  files,
  update,
}: {
  field: Field;
  files: Asset[];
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
          <Input id={id} type="text" inputMode="url" value={value} onChange={e=>update(e.target.value)} placeholder="/assets/image.jpg or https://…"/>
        </details>
      ) : kind === "text" && /description|detail|biography|heading/i.test(label) ? (
        <Textarea
          className="min-h-10 max-h-64"
          id={id}
          rows={3}
          value={value}
          onChange={(e) => update(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={kind === "email" ? "email" : "text"}
          inputMode={kind === "email" ? "email" : kind === 'url' ? 'url' : 'text'}
          spellCheck={kind==='text'}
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
          <ImagePicker files={files} select={update} />
        </div>
      )}
    </div>
  );
}
function rowName(row: Row) {
  return (
    row.fields
      .find((f) => f.kind === "text" && f.value.trim())
      ?.value.slice(0, 55) ||
    row.fields[0]?.label ||
    "Item"
  );
}
function AddItem({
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
      <DialogTrigger asChild><Button variant="outline" size="sm"><Plus/>Add item</Button></DialogTrigger>
      <DialogContent><DialogTitle>Add item</DialogTitle>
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
  initialSite: Site;
  files: Asset[];
  active?: boolean;
  onDirty: (dirty: boolean) => void;
};
export function PortfolioEditor({
  target,
  section,
  onSectionChange,
  onSaved,
  initialSite,
  files,
  active = true,
  onDirty,
}: Props) {
  const [saved, setSaved] = useState(initialSite);
  const [draft, setDraft] = useState(initialSite);
  const [query, search] = useState("");
  const [selected, select] = useState(section ?? initialSite.groups[0]?.id);
  const [expanded,expand]=useState(0);
  const [picker,setPicker]=useState(false);
  const [preview,setPreview]=useState(false);
  const [decision,setDecision]=useState<'discard'|'remove'|null>(null);
  useEffect(()=>{
    setDecision(null);
    const next=section??draft.groups[0]?.id;
    if(next&&draft.groups.some(g=>g.id===next)&&next!==selected){
      select(next);search("");expand(0);setPicker(false);setPreview(false);
    }
  },[section]);
  useEffect(()=>{if(target){select(target.id);search("");expand(0);setPreview(false)}},[target]);
  const [busy, lock] = useState(false);
  const [error, setError] = useState("");
  const [notice, notify] = useState("");
  const dirty =
    draft !== saved &&
    JSON.stringify(draft.groups) !== JSON.stringify(saved.groups);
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
  if (!active) return null;
  const groups = draft.groups;
  const families=grouped(groups);
  const current = groups.find((g) => g.id === selected) ?? groups[0];
  const matches=matchingGroups(groups,query);
  const index=Math.min(expanded,Math.max(0,current.rows.length-1));
  const row=current.rows[index];
  const changed=groups.filter((group,i)=>group!==saved.groups[i]&&JSON.stringify(group)!==JSON.stringify(saved.groups[i]));
  function choose(id: string) {
    expand(0);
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
    notify("");
    setError("");
  }
  function change(action: Change) {
    if(action.type==='duplicate')expand(action.index+1);
    if(action.type==='add')expand(current.rows.length);
    if(action.type==='remove')expand(Math.max(0,action.index-1));
    if(action.type==='up'||action.type==='down')expand(action.index+(action.type==='up'?-1:1));
    update(editGroup(current, action));
  }
  function discard() {
    setDecision(null);
    setDraft(saved);
    setError("");
    notify("Changes discarded.");
  }
  async function save() {
    lock(true);
    setError("");
    notify("");
    try {
      const result = await saveSite(draft);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setSaved(result.data);
      onSaved?.(result.data);
      setDraft(result.data);
      notify("Portfolio saved.");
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
                      choose(g.id);
                      const n=g.rows.findIndex(r=>r.fields.some(f=>f.value.toLowerCase().includes(query.trim().toLowerCase())));
                      if(n>=0)expand(n);
                    }}>{g.label}{changed.includes(g)&&' •'}{current===g&&<Check className="ml-auto"/>}</Button>)}
                  </div>)}
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="focus-actions">
            <Button className="focus-mobile" variant="outline" onClick={()=>setPreview(!preview)}>{preview?'Edit':'Preview'}</Button>
            <span role="status" className="text-xs text-muted-foreground">{busy?'Saving…':dirty?`${changed.length} changed`:notice||'Saved'}</span>
            {dirty&&<Button variant="ghost" disabled={busy} onClick={()=>setDecision('discard')}>Discard</Button>}
            <Button disabled={!dirty||busy} onClick={save} title="Publish all changes"><Save/>Save changes</Button>
          </div>
        </div>
        {error&&<p role="alert" className="mt-2 text-destructive">{error}</p>}
      </div>
      <div className="focus-layout" data-show={preview?'preview':'edit'}>
          <fieldset disabled={busy} key={current.id} className="focus-card">
            <div className="focus-heading">
              <h2>{current.repeatable?`${current.rows.length} items${current.rows.some(r=>r.hidden)?` · ${current.rows.filter(r=>r.hidden).length} hidden`:''}`:'Section details'}</h2>
              <Button variant="ghost" size="sm" aria-label={current.hidden?'Show section':'Hide section'} title={current.hidden?'Show section':'Hide section'} onClick={()=>update({...current,hidden:!current.hidden})}>
                {current.hidden?<><EyeOff/>Hidden</>:<><Eye/>Visible</>}
              </Button>
            </div>
            {current.repeatable&&<div className="focus-items">
              {row?<select aria-label="Select item" value={index} onChange={e=>expand(Number(e.target.value))}>
                {current.rows.map((item,i)=><option key={i} value={i}>{i+1}. {rowName(item)}{item.hidden?' (hidden)':''}</option>)}
              </select>:<p>No items yet</p>}
              {row&&<Button variant="ghost" size="icon-sm" aria-label={row.hidden?'Show item':'Hide item'} title={row.hidden?'Show item':'Hide item'} aria-pressed={!row.hidden} onClick={()=>change({type:'visibility',index})}>{row.hidden?<EyeOff/>:<Eye/>}</Button>}
              <AddItem group={current} add={index=>change({type:'add',index})}/>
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
            {row&&<FieldLayout key={`${current.id}-${index}-${row.template}`} row={row} group={current.id} render={(field,i)=><FieldEditor key={i} field={field} files={files} update={value=>change({type:'field',index,field:i,value})}/>}/>}
            {current.id==='work'&&<div className="focus-fields"><p>Choose which part of this section to edit.</p><Button variant="outline" onClick={()=>choose('cases')}>Case studies</Button><Button variant="outline" onClick={()=>choose('bento')}>More work</Button></div>}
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
