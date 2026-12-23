
import {SignJWT,jwtVerify} from 'jose';
import {cookies,headers} from 'next/headers';
import {db} from './db/index.ts';
import {createHash,randomBytes} from 'node:crypto';

const secret=()=>{
  const value=process.env.AUTH_SECRET;

  if(!value&&process.env.NODE_ENV==='production'){
    throw new Error('AUTH_SECRET must be configured in production');
  }

  return new TextEncoder().encode(
    value||'dev-only-change-this-secret-32chars'
  );
};

export async function signSession(userId:string){
  return new SignJWT({sub:userId})
    .setProtectedHeader({alg:'HS256'})
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret());
}

export async function currentUserId():Promise<string|null>{
  const h=await headers();

  const bearer=h.get('authorization')?.replace(/^Bearer\s+/i,'');

  const c=await cookies();

  const token=bearer||c.get('tg_session')?.value;

  if(!token)return null;

  try{
    const {payload}=await jwtVerify(token,secret());

    return typeof payload.sub==='string'
      ?payload.sub
      :null;
  }catch{
    return null;
  }
}

export async function requireUser(){
  const h=await headers();

  const bearer=h.get('authorization')?.replace(/^Bearer\s+/i,'');

  if(bearer){
    const apiUser=await userFromBearer(bearer);

    if(apiUser)return apiUser;
  }

  const id=await currentUserId();

  if(!id){
    throw Object.assign(
      new Error('Authentication required'),
      {status:401}
    );
  }

  const {rows}=await db().query(
    `SELECT id,display_name,email,diet,allergens,
            city,address,lat,lng,budget
     FROM users
     WHERE id=$1`,
    [id]
  );

  if(!rows[0]){
    throw Object.assign(
      new Error('User not found'),
      {status:401}
    );
  }

  return {
    ...rows[0],
    id:rows[0].id as string
  };
}

export function hashToken(t:string){
  return createHash('sha256')
    .update(t)
    .digest('hex');
}

export async function issueApiToken(userId:string){
  const token=randomBytes(32).toString('base64url');

  await db().query(
    `INSERT INTO api_tokens
     (token_hash,user_id,expires_at)
     VALUES($1,$2,now()+interval '24 hours')`,
    [hashToken(token),userId]
  );

  return token;
}

export async function userFromBearer(token:string){
  const {rows}=await db().query(
    `SELECT u.id,u.display_name,u.email,u.diet,
            u.allergens,u.city,u.address,u.lat,u.lng,u.budget
     FROM api_tokens t
     JOIN users u ON u.id=t.user_id
     WHERE t.token_hash=$1
       AND t.expires_at>now()`,
    [hashToken(token)]
  );

  return rows[0]||null;
}
