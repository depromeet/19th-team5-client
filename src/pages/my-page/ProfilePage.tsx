import { AccountAction } from './components/AccountAction';
import { MemberProfile } from './MemberProfile';

export function ProfilePage() {
  return (
    <MemberProfile>
      <AccountAction action='withdraw' />
    </MemberProfile>
  );
}
