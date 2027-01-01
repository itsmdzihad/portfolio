import '@fontsource-variable/geist';import './dashboard.css';import '../story.css';import '../post-detail.css';
import './workspace.css';
import './inbox.css';
import './portfolio-editor.css';
import './writer.css';
import {Toaster} from '@/components/ui/toaster';
export const metadata={title:'Portfolio Studio · Md Zihad',robots:{index:false,follow:false}};
export default function DashboardLayout({children}:{children:React.ReactNode}){return <>{children}<Toaster/></>}
