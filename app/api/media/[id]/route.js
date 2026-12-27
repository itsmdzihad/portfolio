import {serveMedia} from '@/modules/media/delivery';
export async function GET(request,{params}){return serveMedia(request,(await params).id)}