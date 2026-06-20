import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { Review } from '../models/Review';
import { Order } from '../models/Order';

dotenv.config();

const categoriesData = [
  { name: 'Devices', slug: 'devices' },
  { name: 'Audio', slug: 'audio' },
  { name: 'Accessories', slug: 'accessories' }
];

const productsData = (categoryIds: Record<string, string>) => [
  {
    name: 'Nothing Phone (3)',
    slug: 'nothing-phone-3',
    description: 'A pure expression of premium minimalist technology. Featuring an active LED glyph interface, an advanced 50 MP dual-camera system, a high-refresh-rate LTPO OLED display, and a sustainable recycled aluminum body. Running on Nothing OS with clean transitions and animations.',
    price: 699,
    discountPrice: 649,
    stock: 25,
    sku: 'NOT-PH3-128',
    images: [
      'https://images.unsplash.com/photo-1616348436168-de43ad0db179?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1598327105666-5b89351aff97?q=80&w=600&auto=format&fit=crop'
    ],
    sizes: ['128GB', '256GB'],
    colors: [
      { name: 'Dark Slate', hex: '#1C1C1E' },
      { name: 'Pure White', hex: '#F2F2F7' }
    ],
    rating: 4.8,
    numReviews: 12,
    category: categoryIds['devices']
  },
  {
    name: 'Acoustic Over-Ear ANC Headphones',
    slug: 'acoustic-anc-headphones',
    description: 'Immersive sound, designed for absolute silence. Features hybrid Active Noise Cancelling (ANC), dynamic custom drivers for rich bass and crisp highs, and luxury memory foam earcups covered in breathable knit mesh. Enjoy up to 40 hours of listening time.',
    price: 349,
    discountPrice: 299,
    stock: 15,
    sku: 'ACO-ANC-HD1',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?q=80&w=600&auto=format&fit=crop'
    ],
    sizes: ['Standard'],
    colors: [
      { name: 'Carbon Black', hex: '#000000' },
      { name: 'Silver Mist', hex: '#C7C7CC' }
    ],
    rating: 4.6,
    numReviews: 8,
    category: categoryIds['audio']
  },
  {
    name: 'Carbon Mechanical Keyboard',
    slug: 'carbon-mechanical-keyboard',
    description: 'A tactile typing experience designed for high-performance creative work. Solid aluminum frame, hot-swappable tactile brown switches, pre-lubricated stabilizers, and custom premium double-shot PBT keycaps. Full custom RGB glyph lighting mapping.',
    price: 189,
    stock: 30,
    sku: 'CAR-MECH-KB1',
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1595225476474-87563907a212?q=80&w=600&auto=format&fit=crop'
    ],
    sizes: ['Tenkeyless', 'Full Size'],
    colors: [
      { name: 'Graphite Grey', hex: '#3A3A3C' },
      { name: 'Chalk White', hex: '#E5E5EA' }
    ],
    rating: 4.9,
    numReviews: 15,
    category: categoryIds['accessories']
  },
  {
    name: 'Premium Leather EDC Wallet',
    slug: 'premium-leather-edc-wallet',
    description: 'Slim. Durable. RFID-Protected. Crafted from full-grain vegetable-tanned Italian leather that develops a unique patina over time. Comfortably fits up to 10 cards and cash without the bulk. Premium spring-loaded card quick-access mechanism.',
    price: 89,
    discountPrice: 75,
    stock: 50,
    sku: 'PRE-LTH-WT1',
    images: [
      'https://images.unsplash.com/photo-1627124765135-56c33fc36baf?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1588444839799-beca81d13a5b?q=80&w=600&auto=format&fit=crop'
    ],
    sizes: ['Standard'],
    colors: [
      { name: 'Chestnut Brown', hex: '#583D28' },
      { name: 'Midnight Black', hex: '#1C1C1E' }
    ],
    rating: 4.5,
    numReviews: 6,
    category: categoryIds['accessories']
  },
  {
    name: 'Duo-Charging Desk Mat',
    slug: 'duo-charging-desk-mat',
    description: 'Upgrade your workspace. Crafted from water-resistant vegan leather and soft felt base. Integrated dual 15W wireless chargers to fast-charge your phone and wireless earbuds simultaneously. Clean routing slots for minimalist power cord management.',
    price: 119,
    stock: 40,
    sku: 'DUO-CHG-MAT',
    images: [
      'https://images.unsplash.com/photo-1616440347437-b1c73416efc2?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?q=80&w=600&auto=format&fit=crop'
    ],
    sizes: ['Medium (30x60cm)', 'Large (40x90cm)'],
    colors: [
      { name: 'Ash Grey', hex: '#8E8E93' },
      { name: 'Pitch Black', hex: '#1C1C1E' }
    ],
    rating: 4.7,
    numReviews: 10,
    category: categoryIds['accessories']
  }
];

const seed = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/premium-ecommerce';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await User.deleteMany();
    await Category.deleteMany();
    await Product.deleteMany();
    await Review.deleteMany();
    await Order.deleteMany();
    console.log('Cleared existing collections.');

    // Seed Users
    const adminUser = await User.create({
      name: 'Admin Developer',
      email: 'admin@brand.com',
      password: 'adminpassword', // Will be hashed by pre-save hook
      role: 'admin',
      isVerified: true
    });

    const customerUser = await User.create({
      name: 'John Customer',
      email: 'customer@brand.com',
      password: 'customerpassword', // Will be hashed by pre-save hook
      role: 'customer',
      isVerified: true,
      addresses: [
        {
          street: '128 Vercel Way, Suite A',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94105',
          country: 'United States',
          isDefault: true
        }
      ]
    });
    console.log('Users seeded: Admin (admin@brand.com), Customer (customer@brand.com)');

    // Seed Categories
    const seededCategories = await Category.insertMany(categoriesData);
    console.log('Categories seeded.');

    // Build category map
    const categoryIds: Record<string, string> = {};
    seededCategories.forEach((cat) => {
      categoryIds[cat.slug] = cat._id.toString();
    });

    // Seed Products
    const products = productsData(categoryIds);
    const seededProducts = await Product.insertMany(products);
    console.log('Products seeded.');

    // Seed some reviews
    await Review.create({
      product: seededProducts[0]._id,
      user: customerUser._id,
      rating: 5,
      comment: 'Absolutely stunning phone! The glyph interface is gorgeous, and the battery life easily reaches two full days. Essential purchase!'
    });

    await Review.create({
      product: seededProducts[1]._id,
      user: customerUser._id,
      rating: 4,
      comment: 'Audio quality is excellent. The noise cancellation is solid. The headband is slightly tight at first but stretches out to be comfortable.'
    });
    console.log('Product reviews seeded.');

    console.log('Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seed();
