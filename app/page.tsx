import RoomsApp from './rooms-app';
import { signOutAction } from './actions';
import { getUser } from '@/auth';
export const dynamic='force-dynamic';
export default async function Page(){
  const u=await getUser();
  return <RoomsApp user={u?{name:u.fullName||u.email.split('@')[0],id:u.userId}:null} signOut={signOutAction}/>;
}
