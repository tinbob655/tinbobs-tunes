import { Text, View } from 'react-native';

import { Styles } from '@/styles/styles';

interface PageHeaderProps {
  title: string;
  subtitle: string;
}

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <View style={Styles.pageHeader}>
      <Text style={Styles.eyebrow}>YOUR MUSIC</Text>
      <Text style={Styles.pageTitle}>{title}</Text>
      <Text style={Styles.pageSubtitle}>{subtitle}</Text>
      <View style={Styles.glowDivider} />
    </View>
  );
}
