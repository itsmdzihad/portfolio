import type {ContactRecord} from './inbox.model';
import {contactInitials} from './initials';

export type NotificationContact=Pick<ContactRecord,'_id'|'name'|'email'|'message'|'createdAt'>;

function escapeHtml(value:string){
 return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;');
}

function inboxUrl(id:string,base?:string){
 if(!base||!URL.canParse(base))return '';
 const url=new URL(base);
 if(url.protocol!=='https:'&&url.protocol!=='http:')return '';
 const inbox=new URL('/dashboard/inbox',url.origin);
 inbox.searchParams.set('message',id);
 return inbox.href;
}

// Inline styles and presentation tables keep the message readable without the head CSS.
export function contactNotification(contact:NotificationContact,base?:string){
 const {createdAt}=contact;
 const timeZone='Asia/Dhaka';
 const date=createdAt.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone});
 const time=createdAt.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone});
 const received=`${date} · ${time} (Dhaka)`;
 const link=inboxUrl(contact._id,base);
 const text=`From: ${contact.name} <${contact.email}>\nReceived: ${received}\n\n${contact.message}`+
  (link?`\n\nOpen in Portfolio Studio: ${link}`:'');
 const name=escapeHtml(contact.name),email=escapeHtml(contact.email);
 const message=escapeHtml(contact.message).replace(/\r\n?|\n/g,'<br>');
 const initials=contactInitials(contact.name);
 const html=`<!doctype html>
<html lang="en">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <title>New message from your portfolio</title>
 <style>
  @media only screen and (max-width:480px){
   .outer{padding:12px 6px!important}.inner{padding-left:20px!important;padding-right:20px!important}
   .source{letter-spacing:1px!important;font-size:10px!important}.open{display:block!important;text-align:center!important}
  }
 </style>
</head>
<body style="margin:0;padding:0;background-color:#f3f5f9;font-family:Arial,'Noto Sans Bengali',sans-serif;color:#171b26">
 <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${name} sent you a message through your portfolio.</div>
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f3f5f9">
 <tr><td align="center" class="outer" style="padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:580px;table-layout:fixed;border:1px solid #e1e5ee;border-radius:18px;overflow:hidden;text-align:left">
   <tr><td class="inner" bgcolor="#171b26" style="padding:21px 34px;border-radius:17px 17px 0 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
     <td width="36" height="36" align="center" bgcolor="#aeb5ff" style="border-radius:10px;font-size:23px;line-height:36px;font-weight:800;letter-spacing:-1px;color:#121431">Z.</td>
     <td style="padding-left:10px;color:#f4f5f8;font-weight:bold;letter-spacing:-.4px;font-size:16px">Portfolio Studio</td>
     <td class="source" align="right" style="color:#c3c9db;font-size:11px;letter-spacing:1.6px;font-weight:bold">CONTACT FORM</td>
    </tr></table>
   </td></tr>
   <tr><td class="inner" style="padding:30px 34px 0">
    <h1 style="font-size:28px;letter-spacing:-1px;line-height:34px;color:#171b26;margin:0 0 6px">New message</h1>
    <p style="margin:0;font-size:13px;line-height:20px;color:#626b78">${received}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout:fixed"><tr>
     <td width="44" style="padding:24px 0 20px"><div style="text-align:center;background-color:#e9ebff;color:#292e9c;border-radius:50%;font-size:15px;font-weight:bold;line-height:44px">${escapeHtml(initials)}</div></td>
     <td style="padding:24px 0 20px 13px;overflow-wrap:anywhere;word-break:break-word">
      <div dir="auto" style="font-size:17px;line-height:24px;font-weight:bold;color:#171b26">${name}</div>
      <a href="mailto:${email}" style="font-size:14px;line-height:22px;color:#373bbb;text-decoration:none;word-break:break-all">${email}</a>
     </td>
    </tr></table>
   </td></tr>
   <tr><td class="inner" style="padding:0 34px 30px">
    <div dir="auto" style="border-top:1px solid #e3e6eb;padding:22px 0 26px;color:#262d3b;font-size:16px;line-height:26px;word-wrap:break-word;overflow-wrap:anywhere;word-break:break-word">${message}</div>
    ${link?`<a href="${escapeHtml(link)}" class="open" style="display:inline-block;background-color:#2224bd;color:#ffffff;border-radius:9px;padding:14px 21px;font-size:15px;font-weight:bold;line-height:20px;text-decoration:none">Open in Inbox &nbsp; &#8599;</a>`:''}
   </td></tr>
   <tr><td class="inner" bgcolor="#f8f9fc" style="padding:17px 34px;border-top:1px solid #e3e6eb;border-radius:0 0 17px 17px;color:#586273;font-size:13px;line-height:21px">Reply to this email to reach the sender directly.</td></tr>
  </table>
 </td></tr>
 </table>
</body>
</html>`;
 return {text,html};
}
