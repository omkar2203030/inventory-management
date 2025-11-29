import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { supabase, ProductWithInventory, Category } from '@/lib/supabase';
import { AlertCircle, Camera } from 'lucide-react-native';
import { AddProductModal } from '@/components/AddProductModal';

export default function ScannerScreen() {
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedProduct, setScannedProduct] =
    useState<ProductWithInventory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBarcode, setNewBarcode] = useState<string>('');
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('categories')
        .select('*');

      if (fetchError) throw fetchError;
      setCategories(data || []);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchProductByBarcode = async (barcode: string) => {
    if (barcode === lastScanned) return;

    setLastScanned(barcode);
    setLoading(true);
    setError(null);

    try {
      const { data, error: fetchError } = await supabase
        .from('products')
        .select(
          `
          *,
          inventory(*),
          categories(*)
        `
        )
        .eq('barcode', barcode)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (!data) {
        setNewBarcode(barcode);
        setShowAddModal(true);
        setScannedProduct(null);
        setError(null);
      } else {
        setScannedProduct(data as unknown as ProductWithInventory);
        setError(null);
        setShowAddModal(false);
      }
    } catch (err) {
      setError('Failed to fetch product details');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (data && !loading) {
      fetchProductByBarcode(data);
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Camera size={64} color="#6b7280" />
          <Text style={styles.permissionText}>
            Camera access is required to scan barcodes
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const getStockStatus = () => {
    if (!scannedProduct?.inventory) return null;
    const { in_stock, low_stock_threshold } = scannedProduct.inventory;

    if (in_stock === 0) {
      return { text: 'Out of Stock', color: '#dc2626' };
    } else if (in_stock <= low_stock_threshold) {
      return { text: 'Low Stock', color: '#f59e0b' };
    }
    return { text: 'In Stock', color: '#16a34a' };
  };

  const stockStatus = getStockStatus();

  return (
    <View style={styles.container}>
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing={facing}
          barcodeScannerSettings={{
            barcodeTypes: [
              'qr',
              'ean13',
              'ean8',
              'code128',
              'code39',
              'upc_a',
              'upc_e',
            ],
          }}
          onBarcodeScanned={handleBarcodeScanned}
        />
        <View style={styles.scanOverlay}>
          <View style={styles.scanBox} />
          <Text style={styles.scanText}>
            Position barcode within the frame
          </Text>
        </View>
      </View>

      <ScrollView style={styles.resultsContainer}>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Fetching product details...</Text>
          </View>
        )}

        {!scannedProduct && !loading && showAddModal && (
          <View style={styles.noProductContainer}>
            <AlertCircle size={32} color="#f59e0b" />
            <Text style={styles.noProductText}>Product not found</Text>
            <Text style={styles.noProductSubtext}>
              Tap below to add this new product to inventory
            </Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowAddModal(true)}>
              <Text style={styles.addButtonText}>Add New Product</Text>
            </TouchableOpacity>
          </View>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <AlertCircle size={24} color="#dc2626" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {scannedProduct && !loading && (
          <View style={styles.productCard}>
            <View style={styles.productHeader}>
              <Text style={styles.productName}>{scannedProduct.name}</Text>
              {stockStatus && (
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: stockStatus.color },
                  ]}>
                  <Text style={styles.statusText}>{stockStatus.text}</Text>
                </View>
              )}
            </View>

            <View style={styles.productDetails}>
              <DetailRow label="Brand" value={scannedProduct.brand} />
              <DetailRow label="Model" value={scannedProduct.model} />
              <DetailRow
                label="Category"
                value={scannedProduct.categories?.name || 'N/A'}
              />
              <DetailRow
                label="Barcode"
                value={scannedProduct.barcode}
                mono
              />
              {scannedProduct.description && (
                <DetailRow
                  label="Description"
                  value={scannedProduct.description}
                />
              )}
              <DetailRow
                label="Price"
                value={`₹${scannedProduct.price.toFixed(2)}`}
              />
            </View>

            {scannedProduct.inventory && (
              <View style={styles.inventorySection}>
                <Text style={styles.sectionTitle}>Inventory Status</Text>
                <View style={styles.inventoryGrid}>
                  <InventoryCard
                    label="Total Stock"
                    value={scannedProduct.inventory.total_stock}
                    color="#3b82f6"
                  />
                  <InventoryCard
                    label="In Stock"
                    value={scannedProduct.inventory.in_stock}
                    color="#16a34a"
                  />
                  <InventoryCard
                    label="Out of Stock"
                    value={scannedProduct.inventory.out_of_stock}
                    color="#dc2626"
                  />
                  <InventoryCard
                    label="Low Stock Alert"
                    value={scannedProduct.inventory.low_stock_threshold}
                    color="#f59e0b"
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {!scannedProduct && !loading && !error && (
          <View style={styles.emptyState}>
            <ScanBarcode size={64} color="#9ca3af" />
            <Text style={styles.emptyText}>
              Scan a barcode to view product details
            </Text>
          </View>
        )}
      </ScrollView>

      <AddProductModal
        visible={showAddModal}
        barcode={newBarcode}
        categories={categories}
        onClose={() => {
          setShowAddModal(false);
          setLastScanned('');
        }}
        onSuccess={() => {
          setLastScanned('');
          fetchProductByBarcode(newBarcode);
        }}
      />
    </View>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, mono && styles.monoText]}>
        {value}
      </Text>
    </View>
  );
}

function InventoryCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={[styles.inventoryCard, { borderLeftColor: color }]}>
      <Text style={styles.inventoryLabel}>{label}</Text>
      <Text style={[styles.inventoryValue, { color }]}>{value}</Text>
    </View>
  );
}

function ScanBarcode({ size, color }: { size: number; color: string }) {
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          flex: 1,
          borderWidth: 3,
          borderColor: color,
          borderRadius: 8,
          position: 'relative',
        }}>
        <View
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            right: 0,
            height: 2,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  cameraContainer: {
    height: 300,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  scanOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: {
    width: 250,
    height: 150,
    borderWidth: 3,
    borderColor: '#fff',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  scanText: {
    marginTop: 20,
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 20,
    color: '#374151',
  },
  permissionButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsContainer: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#991b1b',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  noProductContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  noProductText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  noProductSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  addButton: {
    marginTop: 20,
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  productCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  productName: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  productDetails: {
    gap: 12,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  monoText: {
    fontFamily: 'monospace',
  },
  inventorySection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  inventoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  inventoryCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
  },
  inventoryLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  inventoryValue: {
    fontSize: 24,
    fontWeight: '600',
  },
});