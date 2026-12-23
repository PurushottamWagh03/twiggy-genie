
import {NextResponse} from 'next/server';
import bcrypt from 'bcryptjs';
import {db} from '@/lib/db';
import {signSession} from '@/lib/auth';
import {body,errorResponse} from '@/lib/http';

export async function POST(req:Request){
  try{
    const x=await body<any>(req);

    const email=String(x.email||'').trim().toLowerCase();

    if(!email||!x.password){
      return NextResponse.json(
        {error:'Email and password are required'},
        {status:400}
      );
    }

    const {rows}=await db().query(
      `SELECT id,display_name,email,password_hash,
              diet,allergens,city,address,budget
       FROM users
       WHERE LOWER(email)=LOWER($1)`,
      [email]
    );

    if(!rows[0]||!await bcrypt.compare(x.password,rows[0].password_hash)){
      return NextResponse.json(
        {error:'Invalid email or password'},
        {status:401}
      );
    }

    const token=await signSession(rows[0].id);

    const {password_hash,...user}=rows[0];

    const res=NextResponse.json({user});

    res.cookies.set('tg_session',token,{
      httpOnly:true,
      sameSite:'lax',
      secure:process.env.NODE_ENV==='production',
      path:'/',
      maxAge:604800
    });

    return res;

  }catch(e){
    return errorResponse(e);
  }
}
