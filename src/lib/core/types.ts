export type Diet = 'veg'|'jain'|'eggetarian'|'nonveg';
export type VegType = 'veg'|'egg'|'nonveg';
export interface Profile { id?: string; diet: Diet; allergens: string[]; city: string; address?: string; lat?: number; lng?: number; budget?: number; }
export interface Restaurant { id:string; name:string; city:string; cuisine:string; description?:string; lat:number; lng:number; rating:number; open_hours:string; is_open:boolean; price_band:number; }
export interface Dish { id:string; restaurant_id:string; name:string; veg_type:VegType; jain_friendly:boolean; spice_level:number; allergens:string[]; price:number; prep_minutes:number; rating:number; }
export interface CartLine { dishId:string; quantity:number; }
export interface Cart { userId:string; restaurantId?:string; lines:CartLine[]; }
export interface SearchFilters { cuisine?:string; veg?:boolean; maxPrice?:number; minRating?:number; maxEtaMinutes?:number; minSpice?:number; limit?:number; }
export interface SearchHit { restaurant:Omit<Restaurant,'description'>; dishes:Array<Dish & {eta_minutes:number}>; eta_minutes:number; }
export interface Quote { restaurant:Omit<Restaurant,'description'>; items:Array<{dish:Dish;quantity:number;subtotal:number}>; subtotal:number; delivery_fee:number; total:number; eta_minutes:number; }
export interface Confirmation { id:string; userId:string; fingerprint:string; expiresAt:number; used:boolean; total:number; }
export interface Order { id:string; userId:string; restaurantId:string; items:Array<{dishId:string;name:string;quantity:number;price:number}>; total:number; etaMinutes:number; placedAt:number; cancelledAt?:number; }
export class DomainError extends Error { code:string; constructor(code:string,message:string){super(message);this.code=code;this.name='DomainError';} }
