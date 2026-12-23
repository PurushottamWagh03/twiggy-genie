import {NextResponse} from 'next/server';
export function errorResponse(e:unknown){const x=e as {code?:string;message?:string;status?:number;details?:unknown};return NextResponse.json({error:x.message||'Internal server error',code:x.code||'INTERNAL_ERROR',details:x.details},{status:x.status|| (x.code?400:500)});}
export async function body<T=any>(req:Request):Promise<T>{return await req.json() as T;}
