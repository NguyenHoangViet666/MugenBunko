import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { roleNames } from '../../../../shared/roles';
import { Avatar, Facts, Txt } from '@/components/ui';
import type { User } from '@/types';

export function ProfileHead({ user, children }: { user: Pick<User, 'username' | 'displayname' | 'avatarSeed' | 'bio' | 'roles' | 'dateJoined'>; children?: ReactNode }) {
  const roles = user.roles.filter(role => role !== 'reader').map(role => roleNames[role]);
  return <View style={{ gap: 12 }}>
    <View style={styles.head}><Avatar seed={user.avatarSeed || user.username} name={user.displayname} size={72} />
      <View style={{ flex: 1 }}><Txt kind="title">{user.displayname}</Txt><Facts items={[`@${user.username}`, ...roles, user.dateJoined && `Tham gia ${user.dateJoined}`]} /></View></View>
    {!!user.bio && <Txt>{user.bio}</Txt>}
    {children}
  </View>;
}

const styles = StyleSheet.create({ head: { flexDirection: 'row', alignItems: 'center', gap: 14 } });
