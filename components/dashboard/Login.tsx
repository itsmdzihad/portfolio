"use client";
import {useState} from 'react';
import {signIn} from 'next-auth/react';
import {Spinner} from '@/components/ui/spinner';
import {ArrowLeft} from 'lucide-react';
import {Button} from '@/components/ui/button';import {Card} from '@/components/ui/card';
export function Login({ready,error}:{ready:boolean,error:boolean}){
 const [busy,setBusy]=useState(false);
 async function login(){
  if(busy)return;
  setBusy(true);
  const message=new URLSearchParams(location.search).get('message');
  const callbackUrl=location.pathname==='/dashboard/inbox'
   ?'/dashboard/inbox'+(message&&/^[a-f0-9]{64}$/.test(message)?`?message=${message}`:''):'/dashboard';
  try{await signIn('google',{callbackUrl})}catch{setBusy(false)}
 }
 return <main className="grid min-h-dvh place-items-center p-5"><Card className="p-8 w-full max-w-sm"><div className="flex items-center gap-3"><span className="grid bg-primary text-white size-10 place-items-center rounded-lg text-2xl font-bold tracking-tighter">Z.</span><span className="font-semibold text-base tracking-tight">Portfolio Studio</span></div><div><h1 className="font-semibold text-2xl tracking-tight mb-2">Owner sign in</h1><p className="text-muted-foreground">Use your Google account to manage posts, projects and media.</p></div>{error&&<p role="alert" className="text-destructive">Sign-in failed. Try again with the verified owner account.</p>}{ready?<Button size="lg" disabled={busy} aria-busy={busy||undefined} onClick={login}>{busy&&<Spinner size={16}/>}{busy?'Opening Google…':'Continue with Google'}</Button>:<p>Google sign-in is not configured.</p>}<a href="/" className="flex items-center gap-2 text-muted-foreground hover:underline"><ArrowLeft size={15}/>Back to portfolio</a></Card></main>}
