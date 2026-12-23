import restaurants from '../../data/restaurants.json'; import dishes from '../../data/dishes.json'; import {createCatalog} from './core/catalog.ts'; import type {Dish,Restaurant} from './core/types.ts';
export const catalog=createCatalog(restaurants as Restaurant[],dishes as Dish[]);
