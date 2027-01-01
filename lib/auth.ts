import {getServerSession,type NextAuthOptions} from 'next-auth';
import Google from 'next-auth/providers/google';
import {allowed} from '@/policy.mjs';
import {sendScope} from '@/modules/inbox/types';
export const ready=!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET&&process.env.NEXTAUTH_SECRET&&process.env.NEXTAUTH_URL);
export const auth:NextAuthOptions={
 providers:[Google({clientId:process.env.GOOGLE_CLIENT_ID||'',clientSecret:process.env.GOOGLE_CLIENT_SECRET||''})],
 session:{strategy:'jwt'},
 pages:{error:'/dashboard'},
 callbacks:{
 async signIn({account,profile}){
  if(account?.provider!=='google'||!allowed(profile))return false;
  if(account.scope?.split(' ').includes(sendScope)&&account.refresh_token){
   try{
    const {linkGmail}=await import('@/modules/inbox/gmail');
    await linkGmail(account.refresh_token);
   }catch{return '/dashboard/inbox?gmail=error'}
  }
  return true;
 },
 jwt({token,profile}){if(profile)token.verified=allowed(profile);return token},
 session({session,token}){return {...session,verified:token.verified===true}}
 }
};
export async function admin(){
 if(!ready)return false;
 const session=await getServerSession(auth);
 return allowed({email:session?.user?.email,email_verified:session&&'verified' in session&&session.verified});
}
