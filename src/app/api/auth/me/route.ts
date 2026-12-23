
import {NextResponse} from 'next/server';
import {requireUser} from '@/lib/auth';
import {db} from '@/lib/db';
import {errorResponse} from '@/lib/http';

export async function GET(){
  try{
    const user=await requireUser();

    return NextResponse.json({user});

  }catch(e){
    return errorResponse(e);
  }
}

export async function PATCH(req:Request){
  try{
    const user=await requireUser();
    const x=await req.json();

    const diet=x.diet??user.diet;
    const allergens=x.allergens??user.allergens;
    const city=x.city??user.city;
    const address=x.address??user.address;
    const budget=x.budget??user.budget;
    const lat=x.lat??user.lat;
    const lng=x.lng??user.lng;

    if(!['veg','jain','eggetarian','nonveg'].includes(diet)){
      return NextResponse.json(
        {error:'Invalid diet preference'},
        {status:400}
      );
    }

    if(!Array.isArray(allergens)){
      return NextResponse.json(
        {error:'Allergens must be an array'},
        {status:400}
      );
    }

    if(!city||!address||!Number.isFinite(Number(budget))||Number(budget)<=0){
      return NextResponse.json(
        {error:'Please provide valid profile details'},
        {status:400}
      );
    }

    const {rows}=await db().query(
      `UPDATE users
       SET diet=$2,
           allergens=$3,
           city=$4,
           address=$5,
           budget=$6,
           lat=$7,
           lng=$8
       WHERE id=$1
       RETURNING id,display_name,email,diet,
                 allergens,city,address,budget,lat,lng`,
      [
        user.id,
        diet,
        allergens,
        city,
        address,
        Number(budget),
        lat,
        lng
      ]
    );

    if(!rows[0]){
      return NextResponse.json(
        {error:'User profile not found'},
        {status:404}
      );
    }

    return NextResponse.json({user:rows[0]});

  }catch(e){
    return errorResponse(e);
  }
}

export async function DELETE(){
  const res=NextResponse.json({signedOut:true});

  res.cookies.set('tg_session','',{
    httpOnly:true,
    sameSite:'lax',
    secure:process.env.NODE_ENV==='production',
    path:'/',
    maxAge:0
  });

  return res;
}
