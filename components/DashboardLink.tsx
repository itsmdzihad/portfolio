// Keep this outside the editable navbar schema: the session controls both visibility and destination.
export function DashboardLink({owner}:{owner:boolean}){
 return owner?<a className="nav-dashboard" href="/dashboard">Dashboard ↗</a>:null;
}
