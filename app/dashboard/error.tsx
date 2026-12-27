"use client";
import {Button} from '@/components/ui/button';
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="max-w-lg mx-auto p-8 space-y-4"><h1 className="font-semibold text-xl">Could not load the workspace</h1><p>Check the database connection, then try again.</p><Button onClick={reset}>Try again</Button></main>}
