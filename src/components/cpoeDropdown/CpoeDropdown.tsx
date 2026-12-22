
import React, {useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {ChevronDown} from 'lucide-react-native';

type Props = {
  label: string;
  placeholder: string;
  options: {id: string; label: string; disabled?: boolean}[];
  value: string;
  onSelect: (id: string) => void;
  open: boolean;
  onToggle: () => void;
  required?: boolean;
  searchable?: boolean;
  disabled?: boolean;
  emptyText?: string;
};

const CpoeDropdown = ({
  label,
  placeholder,
  options,
  value,
  onSelect,
  open,
  onToggle,
  required = false,
  searchable = true,
  disabled = false,
  emptyText = 'No options found.',
}: Props) => {
  const [search, setSearch] = useState('');

  // Get selected option
  const selectedOption = options.find(
    item => item.id === value,
  );

  // Filter dropdown options
  const filteredOptions = options.filter(item =>
    item.label
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  // Open or close dropdown
  const handleToggleDropdown = () => {
    setSearch('');
    onToggle();
  };

  // Handle option selection
  const handleSelectOption = (id: string) => {
    onSelect(id);
    setSearch('');
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required && (
          <Text style={styles.required}> *</Text>
        )}
      </Text>

      {/* Dropdown Button */}
      <TouchableOpacity
        style={[
          styles.select,
          disabled && styles.disabled,
        ]}
        disabled={disabled}
        onPress={handleToggleDropdown}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{
          expanded: open,
          disabled: disabled,
        }}>
        <Text
          style={[
            styles.selectText,
            !selectedOption && styles.placeholder,
          ]}>
          {selectedOption?.label || placeholder}
        </Text>

        <ChevronDown size={18} color="#71849A" />
      </TouchableOpacity>

      {/* Dropdown Options */}
      {open && !disabled && (
        <View style={styles.dropdownList}>
          {/* Search Input */}
          {searchable && (
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search options"
              placeholderTextColor="#94A3B8"
              style={styles.input}
            />
          )}

          {/* Options List */}
          <ScrollView
            style={styles.optionsList}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {filteredOptions.map(item => (
              <TouchableOpacity
                key={item.id}
                style={[styles.option, item.disabled && styles.disabled]}
                disabled={item.disabled}
                accessibilityRole="button"
                accessibilityState={{disabled: !!item.disabled}}
                onPress={() =>
                  handleSelectOption(item.id)
                }>
                <Text
                  style={[
                    styles.body,
                    item.id === value &&
                      styles.optionSelected,
                  ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Empty Options */}
            {filteredOptions.length === 0 && (
              <Text style={styles.empty}>
                {emptyText}
              </Text>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

export default CpoeDropdown;

const styles = StyleSheet.create({
  field: {
    marginTop: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173B63',
    marginBottom: 6,
  },
  required: {
    color: '#DE3030',
  },
  select: {
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  selectText: {
    fontSize: 13,
    color: '#173B63',
    flex: 1,
  },
  placeholder: {
    color: '#94A3B8',
  },
  dropdownList: {
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    marginTop: 4,
    padding: 8,
    backgroundColor: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D3E0EC',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#173B63',
    fontSize: 13,
    backgroundColor: '#fff',
  },
  optionsList: {
    maxHeight: 200,
  },
  option: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDF3',
  },
  body: {
    fontSize: 13,
    color: '#334E68',
    lineHeight: 20,
  },
  optionSelected: {
    color: '#126797',
    fontWeight: '700',
  },
  empty: {
    color: '#71849A',
    fontSize: 13,
    paddingVertical: 12,
  },
  disabled: {
    opacity: 0.6,
  },
});
