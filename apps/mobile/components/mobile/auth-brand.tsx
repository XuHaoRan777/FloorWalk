import { View } from 'react-native';
import { BrandMark } from './brand-mark';
import { MobileText } from './manager-ui';
import tokens from '../../mobile-tokens.json';

export function AuthBrand() {
  return (
    <View
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: tokens.mobileSpace.md,
        minHeight: 54,
      }}
    >
      <BrandMark size={46} />
      <MobileText role="title" size="xl">
        FloorWalk
      </MobileText>
    </View>
  );
}
