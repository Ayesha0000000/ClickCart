import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = 'https://mncmhidpammhsemaejie.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1uY21oaWRwYW1taHNlbWFlamllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQzOTkxNjcsImV4cCI6MjA3OTk3NTE2N30.mo6ayhxcn7S3AK_ND1p6bTag0alic3WGNNst3D6-UAo';

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// Storage functions for product images
export const productImageStorage = {
  /**
   * Upload product image
   * @param {File} file - Image file to upload
   * @returns {Promise<{url: string, path: string, error: null} | {url: null, path: null, error: string}>}
   */
  uploadImage: async (file) => {
    try {
      // Validate file
      if (!file) {
        return { url: null, path: null, error: 'No file provided' };
      }

      // Check file size (5MB limit)
      const maxSize = 5 * 1024 * 1024; // 5MB in bytes
      if (file.size > maxSize) {
        return { url: null, path: null, error: 'File size must be less than 5MB' };
      }

      // Check file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        return { url: null, path: null, error: 'Only JPEG, PNG, and WebP images are allowed' };
      }

      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(7);
      const fileName = `product_${timestamp}_${randomString}.${fileExt}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('product-images')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Upload error:', error);
        return { url: null, path: null, error: error.message };
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(fileName);

      return {
        url: publicUrl,
        path: fileName,
        error: null
      };
    } catch (err) {
      console.error('Upload exception:', err);
      return { url: null, path: null, error: err.message };
    }
  },

  /**
   * Delete product image
   * @param {string} path - File path to delete
   * @returns {Promise<{success: boolean, error: string | null}>}
   */
  deleteImage: async (path) => {
    try {
      if (!path) {
        return { success: false, error: 'No file path provided' };
      }

      const { error } = await supabase.storage
        .from('product-images')
        .remove([path]);

      if (error) {
        console.error('Delete error:', error);
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err) {
      console.error('Delete exception:', err);
      return { success: false, error: err.message };
    }
  },

  /**
   * Get image public URL from path
   * @param {string} path - File path
   * @returns {string} Public URL
   */
  getImageUrl: (path) => {
    if (!path) return '';
    
    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(path);
    
    return data.publicUrl;
  },

  /**
   * Update product image (delete old, upload new)
   * @param {File} newFile - New image file
   * @param {string} oldPath - Old image path to delete
   * @returns {Promise<{url: string, path: string, error: null} | {url: null, path: null, error: string}>}
   */
  updateImage: async (newFile, oldPath) => {
    try {
      // Delete old image if exists
      if (oldPath) {
        await productImageStorage.deleteImage(oldPath);
      }

      // Upload new image
      return await productImageStorage.uploadImage(newFile);
    } catch (err) {
      console.error('Update exception:', err);
      return { url: null, path: null, error: err.message };
    }
  }
};

export default productImageStorage;