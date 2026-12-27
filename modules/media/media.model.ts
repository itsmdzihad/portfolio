import mongoose,{Schema,type Model} from 'mongoose';
export type Asset={_id:string,name:string,kind:'image'|'video',bytes:number,format:string};
export type MediaRecord=Asset & {publicId:string,deleting:boolean};
const mediaSchema=new Schema<MediaRecord>({_id:String,name:{type:String,required:true},kind:{type:String,enum:['image','video'],required:true},bytes:Number,format:String,publicId:{type:String,required:true,unique:true},deleting:{type:Boolean,default:false}},{timestamps:true,versionKey:false});
export const Media:Model<MediaRecord>=mongoose.models.Media||mongoose.model('Media',mediaSchema,'media');
