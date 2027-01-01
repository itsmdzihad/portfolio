export type Delivery='not_sent'|'sending'|'sent'|'failed'|'unknown';
export type Reply={id:string;text:string;createdAt:string;status:Delivery};
export type MessageSummary={
 id:string;name:string;email:string;preview:string;createdAt:string;unread:boolean;replied:boolean;
};
export type Thread=MessageSummary & {message:string;notification:Delivery;replies:Reply[]};
export type InboxPage={items:MessageSummary[];unread:number;total:number;page:number;pages:number;connected:boolean};
export const sendScope='https://www.googleapis.com/auth/gmail.send';
