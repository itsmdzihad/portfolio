// <input type="datetime-local"> works in the browser's local timezone.
export function toDateTimeLocal(iso?:string){
 if(!iso)return '';
 const date=new Date(iso);
 if(Number.isNaN(date.getTime()))return '';
 const local=new Date(date.getTime()-date.getTimezoneOffset()*60000);
 return local.toISOString().slice(0,16);
}

export function fromDateTimeLocal(value:string){
 if(!value)return '';
 const date=new Date(value);
 return Number.isNaN(date.getTime())?'':date.toISOString();
}
