import { SymbolView } from 'expo-symbols';
import { Pressable, TextInput, View } from 'react-native';

import { Colors, Styles } from '@/styles/styles';

interface SearchBarProps {
  accessibilityLabel: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
}

export default function SearchBar({
  accessibilityLabel,
  placeholder,
  value,
  onChangeText,
}: SearchBarProps) {
  return (
    <View style={Styles.searchBar}>
      <SymbolView
        name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
        size={19}
        tintColor={Colors.muted}
      />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.muted}
        returnKeyType="search"
        style={Styles.searchInput}
        value={value}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          onPress={() => onChangeText('')}
          style={Styles.searchClear}
        >
          <SymbolView
            name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
            size={18}
            tintColor={Colors.muted}
          />
        </Pressable>
      )}
    </View>
  );
}
