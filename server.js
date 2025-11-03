const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3000;

// Service URLs
const USER_SERVICE = 'http://localhost:3001';
const PRODUCT_SERVICE = 'http://localhost:3002';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Helper function to check service health
async function checkService(serviceName, url) {
  try {
    const response = await axios.get(`${url}/health`, { timeout: 2000 });
    return { name: serviceName, status: 'healthy', url, data: response.data };
  } catch (error) {
    return { name: serviceName, status: 'down', url, error: error.message };
  }
}

// API Gateway Routes

// Users - proxy to user service
app.get('/api/users', async (req, res) => {
  try {
    const response = await axios.get(`${USER_SERVICE}/users`);
    res.json(response.data);
  } catch (error) {
    res.status(503).json({ 
      error: 'User service unavailable', 
      details: error.message,
      architecture: 'MICROSERVICES',
      impact: 'Only user operations affected'
    });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const response = await axios.post(`${USER_SERVICE}/users`, req.body);
    res.json(response.data);
  } catch (error) {
    res.status(503).json({ 
      error: 'User service unavailable', 
      details: error.message,
      architecture: 'MICROSERVICES'
    });
  }
});

// Products - proxy to product service
app.get('/api/products', async (req, res) => {
  try {
    const response = await axios.get(`${PRODUCT_SERVICE}/products`);
    res.json(response.data);
  } catch (error) {
    res.status(503).json({ 
      error: 'Product service unavailable', 
      details: error.message,
      architecture: 'MICROSERVICES',
      impact: 'Only product operations affected'
    });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const response = await axios.post(`${PRODUCT_SERVICE}/products`, req.body);
    res.json(response.data);
  } catch (error) {
    res.status(503).json({ 
      error: 'Product service unavailable', 
      details: error.message,
      architecture: 'MICROSERVICES'
    });
  }
});

// Orders - requires both user and product services
app.post('/api/orders', async (req, res) => {
  try {
    const { user_id, product_id, quantity } = req.body;
    
    // Get user from user service
    const userResponse = await axios.get(`${USER_SERVICE}/users/${user_id}`);
    const user = userResponse.data.user;
    
    // Get product from product service
    const productResponse = await axios.get(`${PRODUCT_SERVICE}/products/${product_id}`);
    const product = productResponse.data.product;
    
    // Create order (simplified - stored in memory for demo)
    const order = {
      id: Date.now(),
      user_id: user.id,
      user_name: user.name,
      product_id: product.id,
      product_name: product.name,
      quantity: quantity,
      total_price: product.price * quantity,
      created_at: new Date().toISOString(),
      architecture: 'MICROSERVICES',
      services_used: ['USER-SERVICE', 'PRODUCT-SERVICE']
    };
    
    res.json({
      ...order,
      message: 'Order created using MULTIPLE microservices!'
    });
    
  } catch (error) {
    res.status(503).json({ 
      error: 'Order creation failed - dependent services unavailable', 
      details: error.message,
      architecture: 'MICROSERVICES',
      impact: 'Order depends on both User and Product services'
    });
  }
});

// Service health check
app.get('/api/health', async (req, res) => {
  const services = await Promise.all([
    checkService('User Service', USER_SERVICE),
    checkService('Product Service', PRODUCT_SERVICE)
  ]);
  
  const allHealthy = services.every(service => service.status === 'healthy');
  
  res.json({
    gateway: 'healthy',
    architecture: 'MICROSERVICES',
    services: services,
    overall_status: allHealthy ? 'healthy' : 'degraded',
    message: allHealthy ? 'All services operational' : 'Some services are down - partial functionality available'
  });
});

// Crash individual services
app.post('/api/crash/:service', async (req, res) => {
  const { service } = req.params;
  
  let serviceUrl;
  if (service === 'user') serviceUrl = USER_SERVICE;
  else if (service === 'product') serviceUrl = PRODUCT_SERVICE;
  else return res.status(400).json({ error: 'Invalid service' });
  
  try {
    const response = await axios.post(`${serviceUrl}/crash`);
    res.json({
      message: `Crashing ${service} service...`,
      impact: `Only ${service} operations will be affected`,
      architecture: 'MICROSERVICES',
      benefit: 'Other services continue to work!'
    });
  } catch (error) {
    res.status(503).json({ error: `${service} service already unavailable` });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🔵 MICROSERVICES API GATEWAY running on port ${PORT}`);
  console.log(`📊 Architecture: MICROSERVICES - Distributed services`);
  console.log(`🌐 User Service: ${USER_SERVICE}`);
  console.log(`🌐 Product Service: ${PRODUCT_SERVICE}`);
  console.log(`🎯 Frontend: http://localhost:${PORT}`);
  console.log(`⚠️  Crash Tests: POST /api/crash/user or /api/crash/product`);
});