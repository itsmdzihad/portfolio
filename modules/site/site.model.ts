import mongoose,{Schema,type Model} from 'mongoose';
import type {Group} from './types';
type RecordData={_id:string,version:number,groups:Group[],mediaIds:string[],publicIds:string[]};
const schema=new Schema<RecordData>({_id:String,version:Number,groups:[Schema.Types.Mixed],mediaIds:[String],publicIds:[String]},{versionKey:false,timestamps:true});
export const SiteModel:Model<RecordData>=mongoose.models.PortfolioSite||mongoose.model('PortfolioSite',schema,'portfolio_site');
