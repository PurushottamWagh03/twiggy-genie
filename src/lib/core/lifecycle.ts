import type {Order} from './types.ts'; import {DomainError} from './types.ts';
export type OrderStatus='PLACED'|'ACCEPTED'|'PREPARING'|'OUT_FOR_DELIVERY'|'DELIVERED'|'CANCELLED';
export function statusOf(o:Order,now=new Date()):OrderStatus{if(o.cancelledAt)return 'CANCELLED';const m=now.getTime()-o.placedAt;if(m<60_000)return 'PLACED';if(m<90_000)return 'ACCEPTED';if(m<120_000)return 'PREPARING';if(m<180_000)return 'OUT_FOR_DELIVERY';return 'DELIVERED';}
export function cancelOrder(o:Order,userId:string,now=new Date()):Order{if(o.userId!==userId)throw new DomainError('ORDER_NOT_FOUND','Order not found');if(statusOf(o,now)!=='PLACED')throw new DomainError('CANNOT_CANCEL','Order can only be cancelled before acceptance');return {...o,cancelledAt:now.getTime()};}
