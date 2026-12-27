import {Lines,Placeholder} from '@/components/Loading';

export default function Loading(){
 return <Placeholder label="portfolio" className="placeholder-home">
  <span className="placeholder-nav"/>
  <div className="placeholder-hero"><div><Lines/><Lines count={1}/></div><span/></div>
 </Placeholder>;
}
