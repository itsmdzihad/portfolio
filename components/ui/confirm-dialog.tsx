"use client";
import {useRef} from 'react';
import {AlertDialog} from 'radix-ui';
import {LogOut,Trash2,Undo2} from 'lucide-react';
import {Button} from './button';
import {Spinner} from './spinner';

const icons={delete:Trash2,discard:Undo2,signout:LogOut};
type Props={
  kind:keyof typeof icons;
  title:string;
  description:string;
  confirmLabel:string;
  busyLabel?:string;
  cancelLabel?:string;
  busy?:boolean;
  error?:string;
  onConfirm:()=>void;
  onCancel:()=>void;
};

// Mount when a decision is pending. The caller closes only after the action succeeds.
export function ConfirmDialog({kind,title,description,confirmLabel,busyLabel='Working…',cancelLabel='Cancel',busy,error,onConfirm,onCancel}:Props){
  const previous=useRef<HTMLElement|null>(null);
  const Icon=icons[kind];
  return <AlertDialog.Root open onOpenChange={open=>{if(!open&&!busy)onCancel()}}>
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="studio-alert-overlay"/>
      <AlertDialog.Content className="studio-alert" data-kind={kind} aria-busy={busy}
        onOpenAutoFocus={()=>{previous.current=document.activeElement instanceof HTMLElement?document.activeElement:null}}
        onCloseAutoFocus={event=>{event.preventDefault();previous.current?.focus({preventScroll:true})}}>
        <div className="studio-alert-message">
          <span className="studio-alert-icon" aria-hidden="true"><Icon size={20}/></span>
          <div>
            <AlertDialog.Title>{title}</AlertDialog.Title>
            <AlertDialog.Description>{description}</AlertDialog.Description>
            {error&&<p role="alert">{error}</p>}
          </div>
        </div>
        <div className="studio-alert-buttons">
          <AlertDialog.Cancel asChild><Button type="button" variant="outline" disabled={busy}>{cancelLabel}</Button></AlertDialog.Cancel>
          <Button type="button" variant={kind==='signout'?'default':'destructive'} disabled={busy} aria-busy={busy||undefined} onClick={onConfirm}>
            {busy&&<Spinner size={15}/>}{busy?busyLabel:confirmLabel}
          </Button>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>;
}
