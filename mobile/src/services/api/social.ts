import type { Person } from '@/types';
import api from './client';

export interface Friends { friends: Person[]; received: Person[]; sent: Person[] }
/** none: chưa quen; received: họ mời mình; sent: mình đã mời. */
export type Relation = 'none' | 'friends' | 'received' | 'sent';

export const getFriends = async () => (await api.get<Friends>('/social/friends')).data;
export const relationTo = (list: Friends, id: number): Relation => (['friends', 'received', 'sent'] as const).find(group => list[group].some(person => person.id === id)) || 'none';
