const laptopAPI = require('./laptop_api_service');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const session = require('express-session');

const app = express();

const JWT_SECRET = 'your-super-secret-key-change-this-in-production-2024';

// Middleware
app.use(cors());
app.use(express.json());
app.use(session({
  secret: 'your-session-secret-change-this-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/dynamic_pricing', {
  maxPoolSize: 10,
  minPoolSize: 2,
  socketTimeoutMS: 45000,
  serverSelectionTimeoutMS: 5000,
  family: 4
})
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Product Schema
const productSchema = new mongoose.Schema({}, { strict: false, collection: 'laptops' });
const Product = mongoose.model('Product', productSchema);

// ============================================
// AUTHENTICATION ROUTES
// ============================================

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { shopName, ownerName, email, password, phoneNumber, businessAddress } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Shop owner with this email already registered' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      });
    }

    const user = new User({
      shopName,
      ownerName,
      email,
      password,
      phoneNumber,
      businessAddress
    });

    await user.save();

    const token = jwt.sign(
      { userId: user._id, email: user.email, shopName: user.shopName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log(`✅ New shop registered: ${shopName} (${email})`);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      token,
      user: {
        id: user._id,
        shopName: user.shopName,
        ownerName: user.ownerName,
        email: user.email
      }
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed. Please try again.' 
    });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ 
        success: false, 
        message: 'Account is deactivated' 
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign(
      { userId: user._id, email: user.email, shopName: user.shopName },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log(`✅ Login: ${user.shopName} (${email})`);

    res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user._id,
        shopName: user.shopName,
        ownerName: user.ownerName,
        email: user.email,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed' 
    });
  }
});

// Verify token
app.get('/api/auth/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ success: false, message: 'No token' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        shopName: user.shopName,
        ownerName: user.ownerName,
        email: user.email
      }
    });
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, message: 'Logged out' });
});

// ============================================
// API ROUTES
// ============================================

// 0. FETCH REAL LAPTOPS FROM E-COMMERCE API
// REPLACE your existing /api/fetch-laptops route with this:

app.get('/api/fetch-laptops', async (req, res) => {
  try {
    const { query, limit } = req.query;
    const platforms = ['Amazon', 'Flipkart', 'Walmart', 'eBay'];
    let totalSaved = 0;
    let allProducts = [];

    console.log('🔍 Fetching laptops from all 4 platforms...');

    for (const platform of platforms) {
      try {
        console.log(`  → Fetching from ${platform}...`);
        const products = await laptopAPI.fetchRealLaptops(
          query || 'laptop',
          parseInt(limit) || 10,
          platform
        );

        if (products && products.length > 0) {
          await Product.insertMany(products, { ordered: false })
            .catch(e => console.log(`Note: Some ${platform} duplicates skipped`));
          totalSaved += products.length;
          allProducts = [...allProducts, ...products];
          console.log(`  ✅ ${platform}: ${products.length} saved`);
        }
      } catch (platformError) {
        console.error(`  ❌ ${platform} failed:`, platformError.message);
        // Continue with other platforms even if one fails
      }
    }

    res.json({
      success: true,
      count: totalSaved,
      source: 'E-Commerce API - All Platforms',
      products: allProducts,
      message: `${totalSaved} laptops fetched from 4 platforms and saved`
    });

  } catch (error) {
    console.error('❌ Fetch error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 1. SEARCH PRODUCTS
app.get('/api/search', async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query) {
      return res.json([]);
    }

    console.log(`🔍 Searching for: ${query}`);

    const products = await Product.find({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { product_name: { $regex: query, $options: 'i' } },
        { brand: { $regex: query, $options: 'i' } }
      ]
    }).limit(50);

    console.log(`✅ Found ${products.length} products`);

    const formattedProducts = products.map(p => ({
      product_name: p.product_name || p.name || 'Unknown Product',
      brand: p.brand || 'Unknown',
      ram: p.ram || 'N/A',
      processor: p.processor || 'N/A',
      rating: p.rating || 0,
      price: p.price || 0,
      platform: p.platform || 'Unknown',
      storage: p.storage_gb || p.storage || 'N/A',
      screen_size: p.screen_size || 'N/A'
    }));

    res.json(formattedProducts);
  } catch (error) {
    console.error('❌ Search error:', error);
    res.status(500).json({ error: error.message });
  }
});

// 2. PRICE RECOMMENDATION
app.post('/api/predict-price', async (req, res) => {
  try {
    const { brand, processor, ram, storage_gb, platform, customerPrice, originalPrice } = req.body;

    console.log('🎯 Price recommendation for:', { brand, ram, processor, customerPrice, originalPrice });

    // Validation
    if (customerPrice) {
      const custPrice = parseFloat(customerPrice);
      const origPrice = parseFloat(originalPrice);

      if (custPrice <= 0) {
        return res.json({
          success: false,
          message: 'Invalid price: Must be greater than 0'
        });
      }

      if (origPrice && custPrice > origPrice * 1.5) {
        return res.json({
          success: false,
          message: `Price cannot exceed 150% of original (₹${origPrice.toLocaleString()})`
        });
      }

      if (origPrice && custPrice < origPrice * 0.5) {
        return res.json({
          success: false,
          message: `Price cannot be less than 50% of original (₹${origPrice.toLocaleString()})`
        });
      }
    }

    // Find similar products
    let similar = await Product.find({
      brand: { $regex: new RegExp(`^${brand}$`, 'i') },
      ram: parseInt(ram)
    }).limit(100);

    if (similar.length === 0) {
      console.log('⚠️ No exact match, searching by brand only...');
      similar = await Product.find({
        brand: { $regex: new RegExp(`^${brand}$`, 'i') }
      }).limit(100);
    }

    // Calculate
    const origPrice = parseFloat(originalPrice) || 50000;
    let basePrice, marketAvg, marketMin, marketMax, similarCount;
    
    if (similar.length === 0) {
      console.log('⚠️ No similar products, using original price');
      basePrice = origPrice;
      marketAvg = origPrice;
      marketMin = origPrice * 0.9;
      marketMax = origPrice * 1.1;
      similarCount = 0;
    } else {
      const prices = similar.map(p => p.price || 0).filter(p => p > 0);
      marketAvg = prices.reduce((a, b) => a + b, 0) / prices.length;
      marketMin = Math.min(...prices);
      marketMax = Math.max(...prices);
      basePrice = marketAvg;
      similarCount = similar.length;
    }

    // Apply customer input
    let customerInfluence = 0;
    if (customerPrice && parseFloat(customerPrice) > 0) {
      const custPrice = parseFloat(customerPrice);
      basePrice = (basePrice * 0.6) + (custPrice * 0.4);
      customerInfluence = ((basePrice - marketAvg) / marketAvg) * 100;
    }

    // Pricing strategies (3%, 5%, 8%)
    let optimizedPrice, recommendedPrice, premiumPrice;
    if (origPrice < 50000) {
      optimizedPrice = Math.min(Math.round(basePrice * 1.03), 52000);
      recommendedPrice = Math.min(Math.round(basePrice * 1.05), 53000);
      premiumPrice = Math.min(Math.round(basePrice * 1.08), 56000);
    } else {
      optimizedPrice = Math.round(basePrice * 1.03);
      recommendedPrice = Math.round(basePrice * 1.05);
      premiumPrice = Math.round(basePrice * 1.08);
    }

    const optimizedProfit = ((optimizedPrice - basePrice) / basePrice * 100).toFixed(2);
    const recommendedProfit = ((recommendedPrice - basePrice) / basePrice * 100).toFixed(2);
    const premiumProfit = ((premiumPrice - basePrice) / basePrice * 100).toFixed(2);

    res.json({
      success: true,
      predictions: {
        optimized_price: optimizedPrice,
        recommended_price: recommendedPrice,
        premium_price: premiumPrice,
        optimized_profit: `${optimizedProfit}%`,
        recommended_profit: `${recommendedProfit}%`,
        premium_profit: `${premiumProfit}%`,
        market_avg: Math.round(marketAvg),
        market_min: Math.round(marketMin),
        market_max: Math.round(marketMax),
        similar_products_count: similarCount,
        customer_price: customerPrice ? parseFloat(customerPrice) : 0,
        customer_influence: customerPrice ? `${customerInfluence.toFixed(1)}%` : 'Not provided',
        base_calculation: Math.round(basePrice),
        // ✅✅✅ THIS IS THE FIX - ADDING THE MISSING FIELD ✅✅✅
        original_product_price: Math.round(origPrice),
        formulas: {
          base: customerPrice 
            ? `(Base × 0.6) + (Customer × 0.4) = ${Math.round(basePrice)}`
            : `Base = ${Math.round(marketAvg)}`,
          optimized: `Base × 1.03 (3%) = ${optimizedPrice}`,
          recommended: `Base × 1.05 (5%) = ${recommendedPrice}`,
          premium: `Base × 1.08 (8%) = ${premiumPrice}`,
          context: origPrice < 50000 
            ? `Budget: Caps at 52K, 53K, 56K` 
            : `Premium: 3-8% on ₹${Math.round(origPrice).toLocaleString()}`
        }
      }
    });
  } catch (error) {
    console.error('❌ Prediction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. ANALYTICS OVERVIEW
app.get('/api/analytics/overview', async (req, res) => {
  try {
    console.log('📊 Fetching analytics...');

    const totalProducts = await Product.countDocuments();
    
    const platformStats = await Product.aggregate([
      {
        $group: {
          _id: '$platform',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          avgRating: { $avg: '$rating' }
        }
      }
    ]);
    
    const brandStats = await Product.aggregate([
      {
        $group: {
          _id: '$brand',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);
    
    const priceRanges = await Product.aggregate([
      {
        $group: {
          _id: '$price_category',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      totalProducts,
      platformStats,
      brandStats,
      priceRanges
    });
  } catch (error) {
    console.error('❌ Analytics error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. CLUSTER ANALYSIS
app.get('/api/analytics/clusters', async (req, res) => {
  try {
    const clusterStats = await Product.aggregate([
      {
        $group: {
          _id: '$cluster_name',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          avgRating: { $avg: '$rating' },
          avgPerformance: { $avg: '$performance_score' }
        }
      }
    ]);
    
    res.json({ success: true, clusters: clusterStats });
  } catch (error) {
    console.error('❌ Cluster error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5. DASHBOARD DATA
app.get('/api/dashboard', async (req, res) => {
  try {
    console.log('📊 Fetching dashboard data...');

    const allProducts = await Product.find({}).limit(5000);

    // Platform price comparison
    const platformPrices = {};
    allProducts.forEach(p => {
      const platform = p.platform || 'Unknown';
      if (!platformPrices[platform]) platformPrices[platform] = [];
      if (p.price) platformPrices[platform].push(p.price);
    });

    const priceComparison = [];
    const maxLength = Math.max(...Object.values(platformPrices).map(arr => arr.length));
    for (let i = 0; i < Math.min(maxLength, 20); i++) {
      const dataPoint = { index: i };
      Object.keys(platformPrices).forEach(platform => {
        dataPoint[platform] = platformPrices[platform][i] || null;
      });
      priceComparison.push(dataPoint);
    }

    // Platform analytics
    const platformStats = {};
    allProducts.forEach(p => {
      const platform = p.platform || 'Unknown';
      if (!platformStats[platform]) platformStats[platform] = { prices: [], count: 0 };
      if (p.price) platformStats[platform].prices.push(p.price);
      platformStats[platform].count++;
    });

    const platformAnalytics = Object.keys(platformStats).map(platform => ({
      platform,
      avg_price: Math.round(
        platformStats[platform].prices.reduce((a, b) => a + b, 0) / 
        platformStats[platform].prices.length
      ),
      product_count: platformStats[platform].count
    }));

    // Brand distribution
    const brandCount = {};
    allProducts.forEach(p => {
      const brand = p.brand || 'Unknown';
      brandCount[brand] = (brandCount[brand] || 0) + 1;
    });

    const brandDistribution = Object.keys(brandCount)
      .map(brand => ({ brand, value: brandCount[brand] }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);

    // Rating vs Price
    const ratingVsPrice = allProducts
      .filter(p => p.price && p.rating)
      .slice(0, 200)
      .map(p => ({
        rating: parseFloat(p.rating) || 0,
        price: parseInt(p.price) || 0
      }));

    // Price categories
    const categories = {
      'Budget (<₹30k)': 0,
      'Mid-Range (₹30k-50k)': 0,
      'Premium (₹50k-80k)': 0,
      'Ultra Premium (>₹80k)': 0
    };

    allProducts.forEach(p => {
      const price = p.price || 0;
      if (price < 30000) categories['Budget (<₹30k)']++;
      else if (price < 50000) categories['Mid-Range (₹30k-50k)']++;
      else if (price < 80000) categories['Premium (₹50k-80k)']++;
      else categories['Ultra Premium (>₹80k)']++;
    });

    const priceCategories = Object.keys(categories).map(category => ({
      category,
      count: categories[category]
    }));

    // Segment analysis
    const segments = [
      { segment: 'Budget Laptops', avg_price: 25000 },
      { segment: 'Gaming Laptops', avg_price: 75000 },
      { segment: 'Business Laptops', avg_price: 55000 },
      { segment: 'Premium Ultrabooks', avg_price: 95000 },
      { segment: 'Student Laptops', avg_price: 35000 }
    ];

    const dashboardData = {
      priceComparison,
      platformAnalytics,
      brandDistribution,
      ratingVsPrice,
      priceCategories,
      segmentAnalysis: segments
    };

    console.log('✅ Dashboard data ready');
    res.json(dashboardData);
  } catch (error) {
    console.error('❌ Dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// 6. Health Check
app.get('/api/health', async (req, res) => {
  try {
    const count = await Product.countDocuments();
    res.json({ 
      status: 'OK', 
      database: 'Connected',
      productCount: count,
      timestamp: new Date()
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      database: 'Disconnected',
      error: error.message 
    });
  }
});

// Start Server
const PORT = 5000;
app.listen(PORT, () => {
  console.log('\n🚀 Dynamic Pricing Intelligence System');
  console.log(`✅ Server running on: http://localhost:${PORT}`);
  console.log('📊 MongoDB Database: dynamic_pricing');
  console.log('📁 Collection: laptops');
  console.log('🔐 Authentication: ENABLED\n');
});