import {getServerSession,type NextAuthOptions} from 'next-auth';
import Google from 'next-auth/providers/google';
import {allowed} from '@/policy.mjs';
export const ready=!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET&&process.env.NEXTAUTH_SECRET&&process.env.NEXTAUTH_URL);
export const auth:NextAuthOptions={
 providers:[Google({clientId:process.env.GOOGLE_CLIENT_ID||'',clientSecret:process.env.GOOGLE_CLIENT_SECRET||''})],
 session:{strategy:'jwt'},
 pages:{error:'/dashboard'},
 callbacks:{
 signIn:({account,profile})=>account?.provider==='google'&&allowed(profile),
 jwt({token,profile}){if(profile)token.verified=allowed(profile);return token},
 session({session,token}){return {...session,verified:token.verified===true}}
 }
};
export async function admin(){
 if(!ready)return false;
 const session=await getServerSession(auth);
 return allowed({email:session?.user?.email,email_verified:session&&'verified' in session&&session.verified});
}
