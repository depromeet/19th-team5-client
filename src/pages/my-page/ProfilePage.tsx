import { AccountAction } from './components/AccountAction';
import { MemberProfile } from './MemberProfile';

export function ProfilePage() {
  return (
    <div>
      <MemberProfile />
      <AccountAction action='withdraw' />
    </div>
  );
}
