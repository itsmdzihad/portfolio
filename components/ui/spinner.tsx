import {Loader2} from 'lucide-react';
import {cn} from '@/lib/utils';

export function Spinner({size=16,className}:{size?:number;className?:string}){
 return <Loader2 aria-hidden="true" size={size} className={cn('studio-spinner shrink-0',className)}/>;
}
