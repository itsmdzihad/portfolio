// Keep combining marks (for example, Bengali vowel signs) with their base letter.
const letters=typeof Intl.Segmenter==='function'?new Intl.Segmenter('bn',{granularity:'grapheme'}):null;
export function contactInitials(name:string){
 return name.trim().split(/\s+/).slice(0,2)
  .map(word=>letters?.segment(word).containing(0)?.segment??Array.from(word)[0])
  .join('').toUpperCase();
}
