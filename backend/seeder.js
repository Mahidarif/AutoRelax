import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import Product from './models/Product.js';
import Order from './models/Order.js';

dotenv.config();

const products = [
  // Oil & Additives
  {
    name: 'Premium Engine Oil 5W-30',
    description: 'Advanced full synthetic motor oil designed for optimal engine performance and wear protection.',
    price: 4500,
    purchasePrice: 3200,
    category: 'Oil & Additives',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1615906655593-ad0386982a0f?w=400',
    countInStock: 25,
    rating: 4.8,
    numReviews: 14,
  },
  {
    name: 'High Mileage Synthetic Motor Oil 10W-40',
    description: 'Formulated specifically for vehicles with over 75,000 miles to prevent leaks and sludge.',
    price: 5200,
    purchasePrice: 3700,
    category: 'Oil & Additives',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1596704017254-9b121068fb31?w=400',
    countInStock: 18,
    rating: 4.7,
    numReviews: 9,
  },
  {
    name: 'Complete Fuel System Cleaner & Additive',
    description: 'Restores injector performance, improves fuel economy, and reduces emissions.',
    price: 1500,
    purchasePrice: 950,
    category: 'Oil & Additives',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=400',
    countInStock: 40,
    rating: 4.6,
    numReviews: 22,
  },

  // Brake Oil
  {
    name: 'DOT 4 High Performance Brake Fluid',
    description: 'High dry boiling point brake fluid engineered for modern ABS and disc brake systems.',
    price: 2100,
    purchasePrice: 1400,
    category: 'Brake Oil',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400',
    countInStock: 30,
    rating: 4.9,
    numReviews: 17,
  },
  {
    name: 'Heavy Duty Synthetic Brake Oil',
    description: 'Resists vapor lock and moisture absorption under severe braking conditions.',
    price: 3800,
    purchasePrice: 2600,
    category: 'Brake Oil',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=400',
    countInStock: 15,
    rating: 4.5,
    numReviews: 8,
  },

  // Coolants
  {
    name: 'Universal Long Life Anti-Freeze Coolant',
    description: '50/50 prediluted coolant providing year-round rust and boil-over protection.',
    price: 2200,
    purchasePrice: 1500,
    category: 'Coolants',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=400',
    countInStock: 35,
    rating: 4.7,
    numReviews: 12,
  },
  {
    name: 'Organic Acid Technology (OAT) Coolant',
    description: 'Phosphate-free long life extended coolant formulated for aluminum engines.',
    price: 2800,
    purchasePrice: 1900,
    category: 'Coolants',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=400',
    countInStock: 20,
    rating: 4.8,
    numReviews: 11,
  },

  // Transmission Oil
  {
    name: 'ATF Type F Automatic Transmission Fluid',
    description: 'High shear stability fluid providing smooth gear shifting and anti-wear protection.',
    price: 3500,
    purchasePrice: 2400,
    category: 'Transmission Oil',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1508974239320-0a029497e820?w=400',
    countInStock: 22,
    rating: 4.6,
    numReviews: 10,
  },
  {
    name: 'Dual Clutch & CVT Transmission Oil',
    description: 'Fully synthetic fluid engineered specifically for modern continuously variable transmissions.',
    price: 5500,
    purchasePrice: 3800,
    category: 'Transmission Oil',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=400',
    countInStock: 14,
    rating: 4.9,
    numReviews: 15,
  },

  // Car Shampoo and Cleaning items
  {
    name: 'Ultra Foam Snow Car Shampoo',
    description: 'High-foaming, pH-neutral wash that lifts dirt safely without stripping wax or sealant coatings.',
    price: 1400,
    purchasePrice: 900,
    category: 'Car Shampoo and Cleaning items',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=400',
    countInStock: 45,
    rating: 4.8,
    numReviews: 26,
  },
  {
    name: 'Ceramic Wash & Wax Shampoo',
    description: 'Leaves a hydrophobic SiO2 ceramic barrier with intense gloss and streak-free shine.',
    price: 2100,
    purchasePrice: 1350,
    category: 'Car Shampoo and Cleaning items',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=400',
    countInStock: 30,
    rating: 4.7,
    numReviews: 19,
  },
  {
    name: 'All-Surface Interior Detailer Spray',
    description: 'Cleans and protects dashboard, console, door panels, and screens with UV-blocking finish.',
    price: 1250,
    purchasePrice: 800,
    category: 'Car Shampoo and Cleaning items',
    brand: 'AutoRelax',
    image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=400',
    countInStock: 50,
    rating: 4.6,
    numReviews: 13,
  },

  // Car Maintenance Items
  {
    name: 'Heavy Duty Oil Filter Wrench Set',
    description: 'Adjustable 3-jaw steel filter wrench compatible with filters from 60mm to 100mm diameter.',
    price: 1100,
    purchasePrice: 700,
    category: 'Car Maintenance Items',
    brand: 'AutoRelax Tools',
    image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=400',
    countInStock: 25,
    rating: 4.8,
    numReviews: 18,
  },
  {
    name: 'Digital Tire Pressure Gauge & Light',
    description: 'Precision backlit gauge with instant reading for cars, motorcycles, and bicycles.',
    price: 1750,
    purchasePrice: 1100,
    category: 'Car Maintenance Items',
    brand: 'AutoRelax Tools',
    image: 'https://images.unsplash.com/photo-1578844251758-2f71da64c96f?w=400',
    countInStock: 40,
    rating: 4.9,
    numReviews: 31,
  },
  {
    name: 'Multi-Purpose Fluid Transfer Funnel Set',
    description: 'Flexible-spout anti-spill funnels for engine oil, coolant, transmission, and brake fluid top-ups.',
    price: 650,
    purchasePrice: 380,
    category: 'Car Maintenance Items',
    brand: 'AutoRelax Tools',
    image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=400',
    countInStock: 60,
    rating: 4.5,
    numReviews: 15,
  },
];

const seedDatabase = async () => {
  try {
    if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
      console.error('Refusing to run destructive seed in production without --force flag.');
      process.exit(1);
    }

    await connectDB();

    await Order.deleteMany();
    await Product.deleteMany();
    await User.deleteMany();

    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@shop.com';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'admin123';

    await User.create({
      name: 'Admin User',
      email: adminEmail,
      password: adminPassword,
      isAdmin: true,
    });

    await User.create({
      name: 'John Doe',
      email: 'john@example.com',
      password: process.env.SEED_USER_PASSWORD || 'password123',
    });

    await Product.insertMany(products);

    console.log('Database seeded successfully!');
    console.log(`Admin account created: ${adminEmail}`);
    process.exit(0);
  } catch (error) {
    console.error(`Seed error: ${error.message}`);
    process.exit(1);
  }
};

seedDatabase();
