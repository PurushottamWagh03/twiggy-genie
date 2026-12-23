import {NextResponse} from 'next/server';
import bcrypt from 'bcryptjs';
import {db} from '@/lib/db';
import {signSession} from '@/lib/auth';
import {body,errorResponse} from '@/lib/http';

export async function POST(req:Request){
  try{
    const x=await body<any>(req);
    const name=String(x.name||'').trim();
    const email=String(x.email||'').trim().toLowerCase();

    if(name.length<2||name.length>80)
      throw Object.assign(new Error('Enter a valid full name'),{code:'INVALID_INPUT'});

    if(!/^\S+@\S+\.\S+$/.test(email)||
       typeof x.password!=='string'||
       x.password.length<8)
      throw Object.assign(new Error('Enter a valid email and password of at least 8 characters'),{code:'INVALID_INPUT'});

    const hash=await bcrypt.hash(x.password,12);

    const {rows}=await db().query(
      `INSERT INTO users
       (display_name,email,password_hash,diet,allergens,city,address,budget)
       VALUES($1,$2,$3,'nonveg','{}','Pune',NULL,500)
       RETURNING id,display_name,email,diet,allergens,city,address,budget`,
      [name,email,hash]
    );

    const token=await signSession(rows[0].id);
    const res=NextResponse.json({user:rows[0]},{status:201});

    res.cookies.set('tg_session',token,{
      httpOnly:true,
      sameSite:'lax',
      secure:process.env.NODE_ENV==='production',
      path:'/',
      maxAge:604800
    });

    return res;
  }catch(e){
    const x=e as any;
    if(x.code==='23505')
      return NextResponse.json(
        {error:'Email already registered. Please sign in.'},
        {status:409}
      );
    return errorResponse(e);
  }
}