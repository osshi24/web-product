const { MongoClient, ObjectId } = require('mongodb');
const crypto = require('crypto');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cosmetic_reviews';
const DB_NAME = 'cosmetics_reviews';

const products = [
  {
    name: 'Cetaphil Gentle Skin Cleanser',
    brand: 'Cetaphil',
    category: 'Cleanser',
    description: 'Gentle, non-irritating cleanser cho da nhạy cảm',
    claimedBenefits: ['Làm sạch nhẹ nhàng', 'Không gây khô da', 'An toàn cho da nhạy cảm'],
    imageUrl: 'https://via.placeholder.com/300',
    status: 'done',
    overallScore: 8.2,
    sentimentRatio: { positive: 0.75, negative: 0.1, neutral: 0.15 },
    totalReviews: 145,
    sourceStats: { shopee: 45, tiki: 38, lazada: 42, forum: 20 },
    criteriaScores: [
      { name: 'Hiệu quả làm sạch', score: 8.5, positive_count: 110, negative_count: 15 },
      { name: 'Độ dịu nhẹ', score: 8.8, positive_count: 120, negative_count: 8 },
      { name: 'Giá trị tiền', score: 7.5, positive_count: 95, negative_count: 32 },
      { name: 'Lành tính', score: 8.3, positive_count: 115, negative_count: 12 },
    ],
  },
  {
    name: 'Neutrogena Hydro Boost Hydrating Toner',
    brand: 'Neutrogena',
    category: 'Toner',
    description: 'Toner cấp ẩm với hyaluronic acid',
    claimedBenefits: ['Cấp ẩm sâu', 'Làm mềm da', 'Chuẩn bị da cho serum'],
    imageUrl: 'https://via.placeholder.com/300',
    status: 'done',
    overallScore: 7.8,
    sentimentRatio: { positive: 0.68, negative: 0.15, neutral: 0.17 },
    totalReviews: 98,
    sourceStats: { shopee: 32, tiki: 28, lazada: 25, forum: 13 },
    criteriaScores: [
      { name: 'Độ ẩm', score: 8.1, positive_count: 75, negative_count: 10 },
      { name: 'Kết cấu', score: 7.5, positive_count: 62, negative_count: 18 },
      { name: 'Mùi hương', score: 7.2, positive_count: 55, negative_count: 22 },
      { name: 'Hiệu quả', score: 7.8, positive_count: 68, negative_count: 14 },
    ],
  },
  {
    name: 'Bioderma Sensibio H2O Micellar Water',
    brand: 'Bioderma',
    category: 'Makeup Remover',
    description: 'Nước tẩy trang an toàn cho da nhạy cảm',
    claimedBenefits: ['Tẩy trang hiệu quả', 'Không cần rửa lại', 'Tôn trọng độ pH da'],
    imageUrl: 'https://via.placeholder.com/300',
    status: 'done',
    overallScore: 8.5,
    sentimentRatio: { positive: 0.82, negative: 0.08, neutral: 0.1 },
    totalReviews: 167,
    sourceStats: { shopee: 55, tiki: 48, lazada: 44, forum: 20 },
    criteriaScores: [
      { name: 'Hiệu quả tẩy trang', score: 8.7, positive_count: 135, negative_count: 8 },
      { name: 'An toàn', score: 8.6, positive_count: 138, negative_count: 7 },
      { name: 'Không kích ứng', score: 8.4, positive_count: 130, negative_count: 10 },
      { name: 'Giá trị tiền', score: 8.2, positive_count: 125, negative_count: 15 },
    ],
  },
  {
    name: 'Hada Labo Lotion Premium',
    brand: 'Hada Labo',
    category: 'Lotion',
    description: 'Lotion cấp ẩm nhiều lớp với hyaluronic acid',
    claimedBenefits: ['Cấp ẩm gấp 5 lần', 'Làm săn chắc da', 'Tăng độ bóng mịn'],
    imageUrl: 'https://via.placeholder.com/300',
    status: 'pending',
    overallScore: null,
    sentimentRatio: {},
    totalReviews: 0,
    sourceStats: {},
    criteriaScores: [],
  },
  {
    name: 'La Roche-Posay Effaclar K+',
    brand: 'La Roche-Posay',
    category: 'Face Care',
    description: 'Kem dưỡng cho da dầu, hỗn hợp',
    claimedBenefits: ['Giảm bóng dầu', 'Lợi niệu cân bằng', 'Không gây bít tắc lỗ chân lông'],
    imageUrl: 'https://via.placeholder.com/300',
    status: 'done',
    overallScore: 7.9,
    sentimentRatio: { positive: 0.7, negative: 0.18, neutral: 0.12 },
    totalReviews: 112,
    sourceStats: { shopee: 38, tiki: 32, lazada: 28, forum: 14 },
    criteriaScores: [
      { name: 'Kiểm soát dầu', score: 8.1, positive_count: 85, negative_count: 12 },
      { name: 'Kết cấu', score: 7.7, positive_count: 75, negative_count: 18 },
      { name: 'Khô da', score: 7.5, positive_count: 68, negative_count: 28 },
      { name: 'Hiệu quả', score: 8.0, positive_count: 80, negative_count: 15 },
    ],
  },
];

const reviewTemplates = [
  {
    positive: [
      'Sản phẩm thực sự rất tốt! Da mềm mịn sau khi sử dụng. Tôi rất hài lòng với kết quả.',
      'Mua lần thứ 2 rồi, chất lượng luôn ổn định. Giá hợp lý, chất lượng tốt.',
      'Tuyệt vời! Khuyên bạn bè mua và đều thích. Không hề thất vọng.',
      'Hiệu quả đúng như quảng cáo. Dùng được khoảng 2 tuần đã thấy cải thiện rõ rệt.',
      'Sản phẩm chính hãng, giao nhanh. Chất lượng tốt, đáng giá tiền.',
    ],
    negative: [
      'Không hiệu quả như mong đợi. Dùng 2 tuần chưa thấy thay đổi gì.',
      'Gây kích ứng cho da tôi. Phải ngừng sử dụng ngay.',
      'Mùi hôi khó chịu. Không muốn mua lại lần nữa.',
      'Giá quá đắt so với chất lượng. Có thể tìm thứ tốt hơn với giá rẻ hơn.',
      'Sản phẩm ổn nhưng chưa tới mức tuyệt vời như người ta nói.',
    ],
    neutral: [
      'Sản phẩm bình thường. Hiệu quả cơ bản, không có gì đặc biệt.',
      'OK nhưng chưa chắc có lần nữa không. Thử xem có tốt hơn không.',
      'Cũng được, mua vì giá rẻ. Dùng được một thời gian rồi thôi.',
      'Bình thường thôi. Có ích nhưng không phải là cứu tinh.',
    ],
  },
];

const keywords = {
  positive: ['hiệu quả', 'tốt', 'an toàn', 'dịu nhẹ', 'mịn màng', 'sạch', 'ẩm', 'yêu thích'],
  negative: ['kích ứng', 'không hiệu quả', 'tệ', 'lãng phí tiền', 'hôi', 'khô'],
};

function generateContentHash(content) {
  return crypto.createHash('md5').update(content).digest('hex');
}

function getRandomDate(daysAgo = 90) {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
  return date;
}

function generateReviews(products) {
  const reviews = [];
  const sources = ['shopee', 'tiki', 'lazada', 'forum'];

  products.forEach((product) => {
    if (product.status === 'done' && product.totalReviews > 0) {
      let reviewCount = product.totalReviews;

      // Distribute reviews across sources and sentiments
      for (const source of sources) {
        const sourceCount = product.sourceStats[source] || 0;
        if (sourceCount === 0) continue;

        for (let i = 0; i < sourceCount; i++) {
          // Distribute sentiments based on sentimentRatio
          const rand = Math.random();
          let sentiment = 'neutral';
          let reviewText = '';

          if (rand < product.sentimentRatio.positive) {
            sentiment = 'positive';
            reviewText =
              reviewTemplates[0].positive[
                Math.floor(Math.random() * reviewTemplates[0].positive.length)
              ];
          } else if (rand < product.sentimentRatio.positive + product.sentimentRatio.negative) {
            sentiment = 'negative';
            reviewText =
              reviewTemplates[0].negative[
                Math.floor(Math.random() * reviewTemplates[0].negative.length)
              ];
          } else {
            sentiment = 'neutral';
            reviewText =
              reviewTemplates[0].neutral[
                Math.floor(Math.random() * reviewTemplates[0].neutral.length)
              ];
          }

          const review = {
            productId: product._id.toString(),
            source,
            content: reviewText,
            contentHash: generateContentHash(reviewText + Math.random()),
            date: getRandomDate(),
            rating: sentiment === 'positive' ? 4 + Math.random() : sentiment === 'negative' ? 1 + Math.random() * 2 : 3 + Math.random(),
            sentiment,
            keywords:
              sentiment === 'positive'
                ? keywords.positive.slice(0, 2 + Math.floor(Math.random() * 3))
                : sentiment === 'negative'
                  ? keywords.negative.slice(0, 1 + Math.floor(Math.random() * 2))
                  : ['sản phẩm', 'bình thường'],
            relevantBenefits: product.claimedBenefits.slice(
              0,
              1 + Math.floor(Math.random() * product.claimedBenefits.length),
            ),
            rawUrl: `https://${source}.com/review-${Math.random().toString(36).substr(2, 9)}`,
          };

          reviews.push(review);
        }
      }
    }
  });

  return reviews;
}

async function seedDatabase() {
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    const db = client.db(DB_NAME);

    console.log('🌱 Bắt đầu seed dữ liệu...');

    // Add IDs to products
    const productsWithIds = products.map((p) => ({
      ...p,
      _id: new ObjectId(),
    }));

    // Generate reviews
    const reviews = generateReviews(productsWithIds);

    // Drop existing collections
    try {
      await db.collection('products').deleteMany({});
      console.log('✓ Xóa products cũ');
    } catch (e) {
      console.log('ℹ Products collection chưa tồn tại');
    }

    try {
      await db.collection('reviews').deleteMany({});
      console.log('✓ Xóa reviews cũ');
    } catch (e) {
      console.log('ℹ Reviews collection chưa tồn tại');
    }

    // Insert products
    const productResult = await db.collection('products').insertMany(productsWithIds);
    console.log(`✓ Inserted ${productResult.insertedCount} products`);

    // Insert reviews
    const reviewResult = await db.collection('reviews').insertMany(reviews);
    console.log(`✓ Inserted ${reviewResult.insertedCount} reviews`);

    // Create indexes
    await db.collection('products').createIndex({ name: 'text', brand: 'text' });
    await db.collection('products').createIndex({ brand: 1 });
    await db.collection('products').createIndex({ status: 1 });
    await db.collection('products').createIndex({ overallScore: -1 });
    await db.collection('reviews').createIndex({ productId: 1 });
    await db.collection('reviews').createIndex({ productId: 1, sentiment: 1 });
    await db.collection('reviews').createIndex({ productId: 1, source: 1 });
    await db.collection('reviews').createIndex({ productId: 1, contentHash: 1 }, { unique: true });
    console.log('✓ Created indexes');

    console.log('\n✨ Seed dữ liệu thành công!');
    console.log(`📊 Thống kê:`);
    console.log(`   - ${productsWithIds.length} sản phẩm`);
    console.log(`   - ${reviews.length} đánh giá`);
  } catch (error) {
    console.error('❌ Lỗi khi seed dữ liệu:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seedDatabase();
