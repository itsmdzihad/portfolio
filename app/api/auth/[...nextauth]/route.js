import NextAuth from 'next-auth';
import {auth,ready} from '@/lib/auth';
const handler=ready?NextAuth(auth):()=>new Response('OAuth not configured',{status:503});
export {handler as GET,handler as POST};