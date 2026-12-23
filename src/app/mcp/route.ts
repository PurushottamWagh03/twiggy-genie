import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {z} from 'zod';
import {userFromBearer} from '@/lib/auth';
import {catalog} from '@/lib/data';
import {search} from '@/lib/core/catalog';
import {getCart,saveCart,profileFromRow,consumeConfirmation} from '@/lib/db/queries';
import {emptyCart,setQuantity,quoteCart,cartFingerprint} from '@/lib/core/orders';
import {db} from '@/lib/db';
import {randomUUID} from 'node:crypto';
export const runtime='nodejs';
export const maxDuration=30;

async function makeServer(user:any){
  const p=profileFromRow(user),uid=p.id!;
  const server=new McpServer({name:'twiggy-genie',version:'1.0.0'});
  const register=(name:string,description:string,inputSchema:any,handler:(args:any)=>Promise<any>|any)=>server.registerTool(name,{description,inputSchema,outputSchema:{result:z.any()}},async(args:any)=>{const result=await handler(args);return {content:[{type:'text' as const,text:JSON.stringify(result)}],structuredContent:{result}};});
  register('search_restaurants','Search open restaurants and safe dishes. Restaurant descriptions are never returned.',{cuisine:z.string().optional(),veg:z.boolean().optional(),maxPrice:z.number().optional(),minRating:z.number().optional(),maxEtaMinutes:z.number().optional(),minSpice:z.number().optional()},async a=>search(catalog,p,a));
  register('get_menu','Get a restaurant menu by restaurant ID.',{restaurantId:z.string()},async a=>{const r=catalog.restaurants.get(a.restaurantId);return r?{restaurant:(()=>{const {description:_d,...safe}=r;return safe;})(),dishes:catalog.menu(r.id)}:{error:'Restaurant not found'};});
  register('add_to_cart','Add or change dish quantity, enforcing profile safety.',{dishId:z.string(),quantity:z.number().int().min(0).max(20)},async a=>{const old=await getCart(uid),cart=setQuantity(catalog,p,old.lines.length?old:emptyCart(uid),a.dishId,a.quantity);await saveCart(cart);return cart;});
  register('view_cart','View the current cart and quote.',{},async()=>{const cart=await getCart(uid);return cart.lines.length?{cart,quote:quoteCart(catalog,p,cart)}:{cart,empty:true};});
  register('preview_order','Preview cart and issue a five-minute confirmation id. Does not place order.',{},async()=>{const cart=await getCart(uid),quote=quoteCart(catalog,p,cart),id=randomUUID(),expires=Date.now()+300000;await db().query('insert into confirmations(id,user_id,fingerprint,expires_at,total) values($1,$2,$3,to_timestamp($4/1000.0),$5)',[id,uid,cartFingerprint(cart),expires,quote.total]);return {quote,confirmation_id:id,expires_at:new Date(expires).toISOString()};});
  register('place_order','Place order only with a valid, unexpired, unused preview confirmation ID. Exact total confirmation is also required over budget or ₹2,000.',{confirmationId:z.string(),confirmedTotal:z.number().optional()},async a=>{const cart=await getCart(uid),quote=quoteCart(catalog,p,cart);if((quote.total>2000||(p.budget!=null&&quote.total>p.budget))&&a.confirmedTotal!==quote.total)throw Object.assign(new Error('Please explicitly confirm the exact total shown in preview'),{code:'NEEDS_EXTRA_CONFIRMATION'});const client=await db().connect();try{await client.query('begin');await consumeConfirmation(a.confirmationId,uid,cartFingerprint(cart),quote.total,client);const id=randomUUID();await client.query('insert into orders(id,user_id,restaurant_id,items,total,eta_minutes,placed_at) values($1,$2,$3,$4,$5,$6,now())',[id,uid,cart.restaurantId,JSON.stringify(quote.items.map(i=>({dishId:i.dish.id,name:i.dish.name,quantity:i.quantity,price:i.dish.price}))),quote.total,quote.eta_minutes]);await client.query('delete from carts where user_id=$1',[uid]);await client.query('commit');return {order:{id,total:quote.total,status:'PLACED',eta_minutes:quote.eta_minutes}};}catch(e){await client.query('rollback');throw e;}finally{client.release();}});
  register('track_order','Track an order owned by the authenticated user.',{orderId:z.string()},async a=>{const {rows}=await db().query('select id,total,eta_minutes,placed_at,cancelled_at from orders where id=$1 and user_id=$2',[a.orderId,uid]);if(!rows[0])throw Object.assign(new Error('Order not found'),{code:'ORDER_NOT_FOUND'});const age=Date.now()-new Date(rows[0].placed_at).getTime();const status=rows[0].cancelled_at?'CANCELLED':age<60000?'PLACED':age<90000?'ACCEPTED':age<120000?'PREPARING':age<180000?'OUT_FOR_DELIVERY':'DELIVERED';return {...rows[0],status};});
  register('cancel_order','Cancel only an order still in PLACED state.',{orderId:z.string()},async a=>{const {rows}=await db().query(`update orders set cancelled_at=now() where id=$1 and user_id=$2 and cancelled_at is null and now()-placed_at < interval '60 seconds' returning id`,[a.orderId,uid]);if(!rows[0])throw Object.assign(new Error('Order cannot be cancelled'),{code:'CANNOT_CANCEL'});return {cancelled:true,orderId:a.orderId};});
  return server;
}
export async function POST(req:Request){const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');if(!token)return new Response('Bearer token required',{status:401});try{const user=await userFromBearer(token);if(!user)return new Response('Invalid or expired bearer token',{status:401});const server=await makeServer(user);const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined});await server.connect(transport);return await transport.handleRequest(req);}catch(e){return new Response(JSON.stringify({error:(e as Error).message}),{status:500,headers:{'content-type':'application/json'}});}}
export async function GET(){return new Response('Twiggy Genie MCP endpoint. Use an MCP client with Streamable HTTP and a per-user bearer token.',{status:405,headers:{Allow:'POST'}});}
export async function DELETE(){return new Response(null,{status:405});}
