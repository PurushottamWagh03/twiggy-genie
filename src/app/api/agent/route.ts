import {NextResponse} from 'next/server';import {requireUser} from '@/lib/auth';import {runGenie} from '@/lib/agent/genie';import {errorResponse} from '@/lib/http';
export const maxDuration=60;
export async function POST(req:Request){try{const user=await requireUser(),{messages}=await req.json();if(!Array.isArray(messages)||!messages.length)throw Object.assign(new Error('messages array is required'),{code:'INVALID_INPUT'});return NextResponse.json(await runGenie(user,messages));}catch(e){return errorResponse(e);}}
