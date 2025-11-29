import { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { supabase, Category } from '@/lib/supabase';
import { X } from 'lucide-react-native';

interface AddProductModalProps {
  visible: boolean;
  barcode: string;
  categories: Category[];
  onClose: () => void;
  onSuccess: () => void;
}

export function AddProductModal({
  visible,
  barcode,
  categories,
  onClose,
  onSuccess,
}: AddProductModalProps) {
  const [productName, setProductName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [price, setPrice] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    categories[0]?.id || ''
  );
  const [description, setDescription] = useState('');
  const [totalStock, setTotalStock] = useState('0');
  const [inStock, setInStock] = useState('0');
  const [outOfStock, setOutOfStock] = useState('0');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [loading, setLoading] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string>('basic');

  const resetForm = () => {
    setProductName('');
    setBrand('');
    setModel('');
    setPrice('');
    setDescription('');
    setTotalStock('0');
    setInStock('0');
    setOutOfStock('0');
    setLowStockThreshold('5');
    setSelectedCategory(categories[0]?.id || '');
  };

  const validateForm = () => {
    if (!productName.trim()) {
      Alert.alert('Error', 'Please enter product name');
      return false;
    }
    if (!brand.trim()) {
      Alert.alert('Error', 'Please enter brand name');
      return false;
    }
    if (!model.trim()) {
      Alert.alert('Error', 'Please enter model number');
      return false;
    }
    if (!selectedCategory) {
      Alert.alert('Error', 'Please select a category');
      return false;
    }
    if (isNaN(parseFloat(price))) {
      Alert.alert('Error', 'Please enter a valid price');
      return false;
    }
    if (
      isNaN(parseInt(totalStock)) ||
      isNaN(parseInt(inStock)) ||
      isNaN(parseInt(outOfStock))
    ) {
      Alert.alert('Error', 'Please enter valid stock numbers');
      return false;
    }
    return true;
  };

  const handleSaveProduct = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const { data: productData, error: productError } = await supabase
        .from('products')
        .insert([
          {
            barcode,
            name: productName.trim(),
            brand: brand.trim(),
            model: model.trim(),
            category_id: selectedCategory,
            description: description.trim(),
            price: parseFloat(price),
            image_url: '',
          },
        ])
        .select()
        .single();

      if (productError) throw productError;

      const { error: inventoryError } = await supabase
        .from('inventory')
        .insert([
          {
            product_id: productData.id,
            total_stock: parseInt(totalStock),
            in_stock: parseInt(inStock),
            out_of_stock: parseInt(outOfStock),
            low_stock_threshold: parseInt(lowStockThreshold),
          },
        ]);

      if (inventoryError) throw inventoryError;

      Alert.alert('Success', 'Product saved successfully!');
      resetForm();
      onClose();
      onSuccess();
    } catch (error) {
      console.error('Error saving product:', error);
      Alert.alert('Error', 'Failed to save product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const updateStockFields = (total: string) => {
    const totalNum = parseInt(total) || 0;
    const inStockNum = parseInt(inStock) || 0;
    const outStockNum = totalNum - inStockNum;
    setTotalStock(total);
    setOutOfStock(outStockNum.toString());
  };

  const updateInStock = (inStockValue: string) => {
    const inStockNum = parseInt(inStockValue) || 0;
    const totalNum = parseInt(totalStock) || 0;
    const outStockNum = totalNum - inStockNum;
    setInStock(inStockValue);
    setOutOfStock(outStockNum.toString());
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Add New Product</Text>
          <TouchableOpacity onPress={onClose} disabled={loading}>
            <X size={28} color="#111827" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.barcodeDisplay}>
            <Text style={styles.barcodeLabel}>Barcode</Text>
            <Text style={styles.barcodeValue}>{barcode}</Text>
          </View>

          <SectionHeader
            title="Basic Information"
            section="basic"
            expanded={expandedSection === 'basic'}
            onPress={() => setExpandedSection('basic')}
          />
          {expandedSection === 'basic' && (
            <View style={styles.section}>
              <FormField
                label="Product Name"
                placeholder="e.g., Refrigerator"
                value={productName}
                onChangeText={setProductName}
                editable={!loading}
              />
              <FormField
                label="Brand"
                placeholder="e.g., LG, Samsung"
                value={brand}
                onChangeText={setBrand}
                editable={!loading}
              />
              <FormField
                label="Model Number"
                placeholder="e.g., RB-5000"
                value={model}
                onChangeText={setModel}
                editable={!loading}
              />
              <FormField
                label="Price (₹)"
                placeholder="0.00"
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
                editable={!loading}
              />
            </View>
          )}

          <SectionHeader
            title="Category & Description"
            section="category"
            expanded={expandedSection === 'category'}
            onPress={() => setExpandedSection('category')}
          />
          {expandedSection === 'category' && (
            <View style={styles.section}>
              <Text style={styles.label}>Category</Text>
              <View style={styles.categoryGrid}>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryChip,
                      selectedCategory === category.id &&
                        styles.categoryChipActive,
                    ]}
                    onPress={() => setSelectedCategory(category.id)}
                    disabled={loading}>
                    <Text
                      style={[
                        styles.categoryChipText,
                        selectedCategory === category.id &&
                          styles.categoryChipTextActive,
                      ]}>
                      {category.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <FormField
                label="Description (Optional)"
                placeholder="Add product details..."
                value={description}
                onChangeText={setDescription}
                multiline={true}
                numberOfLines={3}
                editable={!loading}
              />
            </View>
          )}

          <SectionHeader
            title="Stock Information"
            section="stock"
            expanded={expandedSection === 'stock'}
            onPress={() => setExpandedSection('stock')}
          />
          {expandedSection === 'stock' && (
            <View style={styles.section}>
              <FormField
                label="Total Stock"
                placeholder="0"
                value={totalStock}
                onChangeText={updateStockFields}
                keyboardType="number-pad"
                editable={!loading}
              />
              <FormField
                label="In Stock"
                placeholder="0"
                value={inStock}
                onChangeText={updateInStock}
                keyboardType="number-pad"
                editable={!loading}
              />
              <FormField
                label="Out of Stock"
                placeholder="0"
                value={outOfStock}
                editable={false}
                backgroundColor="#f3f4f6"
              />
              <FormField
                label="Low Stock Threshold"
                placeholder="5"
                value={lowStockThreshold}
                onChangeText={setLowStockThreshold}
                keyboardType="number-pad"
                editable={!loading}
              />
              <Text style={styles.helpText}>
                ℹ️ Low stock threshold: Alert when stock falls below this number
              </Text>
            </View>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={onClose}
              disabled={loading}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.saveButton, loading && styles.buttonDisabled]}
              onPress={handleSaveProduct}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveButtonText}>Save Product</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function SectionHeader({
  title,
  section,
  expanded,
  onPress,
}: {
  title: string;
  section: string;
  expanded: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.sectionHeader} onPress={onPress}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.expandIcon}>{expanded ? '▼' : '▶'}</Text>
    </TouchableOpacity>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType = 'default',
  multiline = false,
  numberOfLines = 1,
  editable = true,
  backgroundColor = '#f9fafb',
}: {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText?: (text: string) => void;
  keyboardType?: 'default' | 'decimal-pad' | 'number-pad';
  multiline?: boolean;
  numberOfLines?: number;
  editable?: boolean;
  backgroundColor?: string;
}) {
  return (
    <View style={styles.formField}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          { backgroundColor },
        ]}
        placeholder={placeholder}
        placeholderTextColor="#9ca3af"
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={numberOfLines}
        editable={editable}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  barcodeDisplay: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  barcodeLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 6,
  },
  barcodeValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    fontFamily: 'monospace',
  },
  section: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  expandIcon: {
    fontSize: 12,
    color: '#6b7280',
  },
  formField: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#111827',
  },
  inputMultiline: {
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryChip: {
    flex: 1,
    minWidth: '45%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  categoryChipActive: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  categoryChipTextActive: {
    color: '#2563eb',
  },
  helpText: {
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
    marginTop: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  saveButton: {
    backgroundColor: '#2563eb',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});