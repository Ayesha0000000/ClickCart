// src/pages/SellerDashboard.js
import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { productImageStorage } from '../config/supabaseStorage';
import { useAuth } from '../context/AuthContext';
import '../styles/SellerDashboard.scss';

function SellerDashboard() {
  const { currentUser } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    oldPrice: '',
    stock: '',
    category: '',
    imageFiles: [],
    imagePreviews: [],
    existingImages: []
  });

  useEffect(() => {
    fetchProducts();
  }, [currentUser]);

  const fetchProducts = async () => {
    try {
      const q = query(collection(db, 'products'), where('sellerId', '==', currentUser.uid));
      const querySnapshot = await getDocs(q);
      const productsData = [];
      querySnapshot.forEach((doc) => {
        productsData.push({ id: doc.id, ...doc.data() });
      });
      setProducts(productsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching products:', error);
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    
    // Validate files
    const validFiles = [];
    const previews = [];

    for (let file of files) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} is not an image file`);
        continue;
      }

      // Check file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        alert(`${file.name} is too large. Max size is 5MB`);
        continue;
      }

      validFiles.push(file);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        previews.push(reader.result);
        if (previews.length === validFiles.length) {
          setFormData(prev => ({
            ...prev,
            imageFiles: [...prev.imageFiles, ...validFiles],
            imagePreviews: [...prev.imagePreviews, ...previews]
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImagePreview = (index) => {
    setFormData(prev => ({
      ...prev,
      imageFiles: prev.imageFiles.filter((_, i) => i !== index),
      imagePreviews: prev.imagePreviews.filter((_, i) => i !== index)
    }));
  };

  const removeExistingImage = (index) => {
    setFormData(prev => ({
      ...prev,
      existingImages: prev.existingImages.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Validate at least one image
      if (formData.imageFiles.length === 0 && formData.existingImages.length === 0) {
        alert('Please add at least one product image');
        return;
      }

      // Validate price
      const price = parseFloat(formData.price);
      if (isNaN(price) || price <= 0) {
        alert('Please enter a valid price');
        return;
      }

      // Validate stock
      const stock = parseInt(formData.stock);
      if (isNaN(stock) || stock < 0) {
        alert('Please enter a valid stock quantity');
        return;
      }

      setUploading(true);
      setUploadProgress('Uploading images...');

      // Upload new images to Supabase
      const uploadedImages = [];
      const imagePaths = [];

      for (let i = 0; i < formData.imageFiles.length; i++) {
        const file = formData.imageFiles[i];
        setUploadProgress(`Uploading image ${i + 1} of ${formData.imageFiles.length}...`);

        const { url, path, error } = await productImageStorage.uploadImage(file);
        
        if (error) {
          throw new Error(`Failed to upload ${file.name}: ${error}`);
        }

        uploadedImages.push(url);
        imagePaths.push(path);
      }

      setUploadProgress('Saving product...');

      // Combine existing images with new uploads
      const allImages = [...formData.existingImages, ...uploadedImages];
      const allPaths = editingProduct 
        ? [...(editingProduct.imagePaths || []), ...imagePaths]
        : imagePaths;

      const productData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: price,
        oldPrice: formData.oldPrice ? parseFloat(formData.oldPrice) : null,
        stock: stock,
        category: formData.category,
        images: allImages,
        imagePaths: allPaths,
        sellerId: currentUser.uid,
        updatedAt: new Date().toISOString()
      };

      if (editingProduct) {
        // Update existing product
        await updateDoc(doc(db, 'products', editingProduct.id), productData);
        alert('Product updated successfully!');
      } else {
        // Add new product
        productData.createdAt = new Date().toISOString();
        await addDoc(collection(db, 'products'), productData);
        alert('Product added successfully!');
      }

      // Reset form and close modal
      resetForm();
      setShowModal(false);
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Error saving product: ' + error.message);
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      oldPrice: product.oldPrice ? product.oldPrice.toString() : '',
      stock: product.stock.toString(),
      category: product.category,
      imageFiles: [],
      imagePreviews: [],
      existingImages: product.images || []
    });
    setShowModal(true);
  };

  const handleDelete = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        const product = products.find(p => p.id === productId);
        
        // Delete images from Supabase Storage
        if (product.imagePaths && product.imagePaths.length > 0) {
          for (let path of product.imagePaths) {
            await productImageStorage.deleteImage(path);
          }
        }

        // Delete product from Firestore
        await deleteDoc(doc(db, 'products', productId));
        alert('Product deleted successfully!');
        fetchProducts();
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error deleting product: ' + error.message);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      oldPrice: '',
      stock: '',
      category: '',
      imageFiles: [],
      imagePreviews: [],
      existingImages: []
    });
    setEditingProduct(null);
  };

  const handleAddNew = () => {
    resetForm();
    setShowModal(true);
  };

  const categories = [
    'Electronics',
    'Fashion',
    'Home & Living',
    'Sports',
    'Books',
    'Beauty',
    'Toys',
    'Grocery',
    'Other'
  ];

  return (
    <div className="seller-dashboard">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>Seller Dashboard</h1>
            <p>Manage your products and inventory</p>
          </div>
          <button className="btn btn-add-product" onClick={handleAddNew}>
            + Add New Product
          </button>
        </div>

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📦</div>
            <div className="stat-info">
              <h3>{products.length}</h3>
              <p>Total Products</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <h3>{products.filter(p => p.stock > 0).length}</h3>
              <p>In Stock</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">❌</div>
            <div className="stat-info">
              <h3>{products.filter(p => p.stock === 0).length}</h3>
              <p>Out of Stock</p>
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="products-section">
          <h2>Your Products</h2>

          {loading ? (
            <div className="loading">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="no-products">
              <p>You haven't added any products yet.</p>
              <button className="btn btn-primary" onClick={handleAddNew}>
                Add Your First Product
              </button>
            </div>
          ) : (
            <div className="products-table">
              <table>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="product-image">
                          {product.images && product.images.length > 0 && product.images[0] ? (
                            <img 
                              src={product.images[0]} 
                              alt={product.name}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://via.placeholder.com/60?text=No+Image';
                              }}
                            />
                          ) : (
                            <img 
                              src="https://via.placeholder.com/60?text=No+Image" 
                              alt={product.name}
                            />
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="product-name">{product.name}</div>
                      </td>
                      <td>{product.category}</td>
                      <td>
                        <div className="product-price">
                          <span className="current">Rs. {product.price?.toLocaleString()}</span>
                          {product.oldPrice && (
                            <span className="old">Rs. {product.oldPrice?.toLocaleString()}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`stock-badge ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}>
                          {product.stock > 0 ? `${product.stock} units` : 'Out of Stock'}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            className="btn-edit"
                            onClick={() => handleEdit(product)}
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button 
                            className="btn-delete"
                            onClick={() => handleDelete(product.id)}
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="product-form">
              <div className="form-group">
                <label>Product Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Enter product name"
                />
              </div>

              <div className="form-group">
                <label>Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  placeholder="Enter product description"
                  rows="4"
                ></textarea>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Price (Rs.) *</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                  />
                </div>

                <div className="form-group">
                  <label>Old Price (Rs.)</label>
                  <input
                    type="number"
                    name="oldPrice"
                    value={formData.oldPrice}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Stock Quantity *</label>
                  <input
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleChange}
                    required
                    min="0"
                    placeholder="0"
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Product Images * (Max 5MB each)</label>
                
                {/* Existing Images (for edit mode) */}
                {formData.existingImages.length > 0 && (
                  <div className="existing-images">
                    <p className="helper-text">Current Images:</p>
                    <div className="image-previews-grid">
                      {formData.existingImages.map((img, index) => (
                        <div key={`existing-${index}`} className="image-preview-item">
                          <img src={img} alt={`Existing ${index + 1}`} />
                          <button
                            type="button"
                            className="remove-preview-btn"
                            onClick={() => removeExistingImage(index)}
                            title="Remove"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Image Previews */}
                {formData.imagePreviews.length > 0 && (
                  <div className="new-images">
                    <p className="helper-text">New Images:</p>
                    <div className="image-previews-grid">
                      {formData.imagePreviews.map((preview, index) => (
                        <div key={`preview-${index}`} className="image-preview-item">
                          <img src={preview} alt={`Preview ${index + 1}`} />
                          <button
                            type="button"
                            className="remove-preview-btn"
                            onClick={() => removeImagePreview(index)}
                            title="Remove"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* File Upload Button */}
                <div className="file-upload-area">
                  <input
                    type="file"
                    id="image-upload"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="image-upload" className="upload-button">
                    📸 Choose Images
                  </label>
                  <p className="helper-text">
                    Select one or multiple images (JPEG, PNG, WebP - Max 5MB each)
                  </p>
                </div>
              </div>

              {/* Upload Progress */}
              {uploadProgress && (
                <div className="upload-progress-bar">
                  <p>⏳ {uploadProgress}</p>
                </div>
              )}

              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-cancel" 
                  onClick={() => setShowModal(false)}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-submit"
                  disabled={uploading}
                >
                  {uploading 
                    ? '⏳ Uploading...' 
                    : editingProduct 
                      ? 'Update Product' 
                      : 'Add Product'
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SellerDashboard;