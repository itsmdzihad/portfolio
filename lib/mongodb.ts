import mongoose from 'mongoose';
const cache = globalThis as typeof globalThis & { portfolioMongo?: Promise<typeof mongoose> };
export default async function connectDB(){
 const uri=process.env.DB_URL;
 if(!uri) throw new Error('Configure DB_URL');
 if(mongoose.connection.readyState===1) return mongoose;
 cache.portfolioMongo ??= mongoose.connect(uri,{dbName:process.env.DB_NAME||'zihad_portfolio',serverSelectionTimeoutMS:7000,maxPoolSize:8}).finally(()=>{delete cache.portfolioMongo});
 return cache.portfolioMongo;
}
export async function disconnect(){await mongoose.disconnect()}
