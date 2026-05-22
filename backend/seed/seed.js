const { MongoClient, ObjectId } = require('mongodb');
const crypto = require('crypto');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cosmetic_reviews';
const DB_NAME = 'cosmetics_reviews';

const products = [
  {
    name: 'Cetaphil Gentle Skin Cleanser',
    brand: 'Cetaphil',
    category: 'Cleanser',
    description: 'Sữa rửa mặt dịu nhẹ, không gây khô da, phù hợp da nhạy cảm',
    claimedBenefits: ['Làm sạch nhẹ nhàng', 'Không gây khô da', 'An toàn cho da nhạy cảm'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/58/14/2b/a98326718da0ce15f882e1bd7405a1e5.png',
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
    name: 'Bioderma Sensibio H2O Micellar Water',
    brand: 'Bioderma',
    category: 'Makeup Remover',
    description: 'Nước tẩy trang micellar an toàn cho da nhạy cảm, không cần rửa lại',
    claimedBenefits: ['Tẩy trang hiệu quả', 'Không cần rửa lại', 'Tôn trọng độ pH da'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/3f/21/0b/2e5384828801f659b1f326e732646b86.jpg',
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
    name: 'La Roche-Posay Effaclar K+',
    brand: 'La Roche-Posay',
    category: 'Face Care',
    description: 'Kem dưỡng kiểm soát dầu cho da dầu và hỗn hợp',
    claimedBenefits: ['Giảm bóng dầu', 'Cân bằng bã nhờn', 'Không gây bít tắc lỗ chân lông'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/34/c1/eb/4fe8594401666801025bbf02955a17fb.jpg',
    status: 'done',
    overallScore: 7.9,
    sentimentRatio: { positive: 0.7, negative: 0.18, neutral: 0.12 },
    totalReviews: 112,
    sourceStats: { shopee: 38, tiki: 32, lazada: 28, forum: 14 },
    criteriaScores: [
      { name: 'Kiểm soát dầu', score: 8.1, positive_count: 85, negative_count: 12 },
      { name: 'Kết cấu', score: 7.7, positive_count: 75, negative_count: 18 },
      { name: 'Không bít lỗ chân lông', score: 7.5, positive_count: 68, negative_count: 28 },
      { name: 'Hiệu quả', score: 8.0, positive_count: 80, negative_count: 15 },
    ],
  },
  {
    name: 'Neutrogena Hydro Boost Water Gel',
    brand: 'Neutrogena',
    category: 'Moisturizer',
    description: 'Gel dưỡng ẩm với hyaluronic acid, thấm nhanh không nhờn',
    claimedBenefits: ['Cấp ẩm sâu', 'Không nhờn rít', 'Làm mềm da', 'Thấm nhanh'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/99/21/f3/977785978a763bfabb19d46a3e3ab071.jpg',
    status: 'done',
    overallScore: 7.8,
    sentimentRatio: { positive: 0.68, negative: 0.15, neutral: 0.17 },
    totalReviews: 98,
    sourceStats: { shopee: 32, tiki: 28, lazada: 25, forum: 13 },
    criteriaScores: [
      { name: 'Độ ẩm', score: 8.1, positive_count: 75, negative_count: 10 },
      { name: 'Kết cấu nhẹ', score: 7.5, positive_count: 62, negative_count: 18 },
      { name: 'Mùi hương', score: 7.2, positive_count: 55, negative_count: 22 },
      { name: 'Hiệu quả', score: 7.8, positive_count: 68, negative_count: 14 },
    ],
  },
  {
    name: 'Hada Labo Gokujyun Premium Lotion',
    brand: 'Hada Labo',
    category: 'Toner',
    description: 'Lotion cấp ẩm với 5 loại hyaluronic acid',
    claimedBenefits: ['Cấp ẩm tối đa', 'Làm săn chắc da', 'Tăng độ bóng mịn', 'Phục hồi da'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/46/f5/23/ae109827e2dd6ca9764d8d1b3da32258.jpg',
    status: 'done',
    overallScore: 8.4,
    sentimentRatio: { positive: 0.8, negative: 0.08, neutral: 0.12 },
    totalReviews: 203,
    sourceStats: { shopee: 72, tiki: 55, lazada: 48, forum: 28 },
    criteriaScores: [
      { name: 'Cấp ẩm', score: 8.8, positive_count: 165, negative_count: 8 },
      { name: 'Kết cấu nhẹ', score: 8.3, positive_count: 148, negative_count: 15 },
      { name: 'Làm mềm da', score: 8.5, positive_count: 158, negative_count: 10 },
      { name: 'Giá trị tiền', score: 8.0, positive_count: 142, negative_count: 22 },
    ],
  },
  {
    name: 'The Ordinary Niacinamide 10% + Zinc 1%',
    brand: 'The Ordinary',
    category: 'Serum',
    description: 'Serum thu nhỏ lỗ chân lông, kiểm soát dầu và làm đều màu da',
    claimedBenefits: ['Thu nhỏ lỗ chân lông', 'Kiểm soát dầu', 'Làm đều màu da', 'Giảm mụn'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/7c/53/a9/97afc1776441f26b7bb71edad0819a29.jpg',
    status: 'done',
    overallScore: 8.6,
    sentimentRatio: { positive: 0.83, negative: 0.07, neutral: 0.1 },
    totalReviews: 312,
    sourceStats: { shopee: 105, tiki: 88, lazada: 78, forum: 41 },
    criteriaScores: [
      { name: 'Thu nhỏ lỗ chân lông', score: 8.4, positive_count: 245, negative_count: 18 },
      { name: 'Kiểm soát dầu', score: 8.7, positive_count: 258, negative_count: 12 },
      { name: 'Làm đều màu', score: 8.2, positive_count: 230, negative_count: 22 },
      { name: 'Giá trị tiền', score: 9.1, positive_count: 290, negative_count: 8 },
    ],
  },
  {
    name: 'Some By Mi AHA BHA PHA 30 Days Miracle Toner',
    brand: 'Some By Mi',
    category: 'Toner',
    description: 'Toner tẩy tế bào chết 3 acid cho da sạch và sáng',
    claimedBenefits: ['Tẩy tế bào chết', 'Sáng da', 'Giảm mụn', 'Làm đều màu da'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/19/8e/27/047376dc234e2202900f91d0a084ecc6.jpg',
    status: 'done',
    overallScore: 8.1,
    sentimentRatio: { positive: 0.76, negative: 0.12, neutral: 0.12 },
    totalReviews: 178,
    sourceStats: { shopee: 68, tiki: 45, lazada: 42, forum: 23 },
    criteriaScores: [
      { name: 'Tẩy tế bào chết', score: 8.3, positive_count: 138, negative_count: 14 },
      { name: 'Sáng da', score: 7.9, positive_count: 122, negative_count: 20 },
      { name: 'Giảm mụn', score: 8.0, positive_count: 128, negative_count: 18 },
      { name: 'Lành tính', score: 7.6, positive_count: 112, negative_count: 28 },
    ],
  },
  {
    name: 'Innisfree Green Tea Seed Serum',
    brand: 'Innisfree',
    category: 'Serum',
    description: 'Serum cấp ẩm từ hạt trà xanh Jeju',
    claimedBenefits: ['Cấp ẩm sâu', 'Chống oxy hóa', 'Làm sáng da', 'Nuôi dưỡng da'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/da/1b/54/e4c5063ee8c2fabd9cc00559b55b628f.jpg',
    status: 'done',
    overallScore: 7.7,
    sentimentRatio: { positive: 0.71, negative: 0.13, neutral: 0.16 },
    totalReviews: 134,
    sourceStats: { shopee: 48, tiki: 38, lazada: 30, forum: 18 },
    criteriaScores: [
      { name: 'Cấp ẩm', score: 7.9, positive_count: 102, negative_count: 14 },
      { name: 'Mùi hương', score: 8.2, positive_count: 110, negative_count: 10 },
      { name: 'Kết cấu', score: 7.5, positive_count: 92, negative_count: 20 },
      { name: 'Hiệu quả sáng da', score: 7.4, positive_count: 88, negative_count: 24 },
    ],
  },
  {
    name: "Paula's Choice Skin Perfecting 2% BHA Liquid",
    brand: "Paula's Choice",
    category: 'Exfoliator',
    description: 'Tẩy tế bào chết BHA dạng lỏng, làm thông thoáng lỗ chân lông',
    claimedBenefits: ['Thông thoáng lỗ chân lông', 'Giảm mụn đầu đen', 'Làm mịn da', 'Chống lão hóa'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/c9/83/a0/e9cf0f260ecb7ba176e87e4561ce120d.png',
    status: 'done',
    overallScore: 8.8,
    sentimentRatio: { positive: 0.85, negative: 0.06, neutral: 0.09 },
    totalReviews: 256,
    sourceStats: { shopee: 88, tiki: 75, lazada: 62, forum: 31 },
    criteriaScores: [
      { name: 'Thông lỗ chân lông', score: 9.0, positive_count: 222, negative_count: 8 },
      { name: 'Giảm mụn đầu đen', score: 8.8, positive_count: 215, negative_count: 10 },
      { name: 'Làm mịn da', score: 8.6, positive_count: 208, negative_count: 12 },
      { name: 'Giá trị tiền', score: 7.8, positive_count: 185, negative_count: 38 },
    ],
  },
  {
    name: 'Laneige Water Sleeping Mask',
    brand: 'Laneige',
    category: 'Sleeping Mask',
    description: 'Mặt nạ ngủ cấp ẩm tối ưu, làm sáng và mịn da qua đêm',
    claimedBenefits: ['Cấp ẩm qua đêm', 'Làm sáng da', 'Phục hồi da', 'Làm mịn da'],
    imageUrl: 'https://salt.tikicdn.com/cache/750x750/ts/product/dc/ae/b7/6545c3a1f6d6660c1af6af7e139ea376.jpg',
    status: 'done',
    overallScore: 8.3,
    sentimentRatio: { positive: 0.79, negative: 0.09, neutral: 0.12 },
    totalReviews: 189,
    sourceStats: { shopee: 65, tiki: 52, lazada: 48, forum: 24 },
    criteriaScores: [
      { name: 'Cấp ẩm', score: 8.6, positive_count: 155, negative_count: 10 },
      { name: 'Làm sáng da', score: 8.1, positive_count: 142, negative_count: 16 },
      { name: 'Mùi hương', score: 8.4, positive_count: 150, negative_count: 12 },
      { name: 'Giá trị tiền', score: 7.9, positive_count: 135, negative_count: 24 },
    ],
  },
];

const reviewTemplates = {
  positive: [
    'Sản phẩm thực sự rất tốt! Da mềm mịn sau khi sử dụng. Tôi rất hài lòng với kết quả.',
    'Mua lần thứ 2 rồi, chất lượng luôn ổn định. Giá hợp lý, chất lượng tốt.',
    'Tuyệt vời! Khuyên bạn bè mua và đều thích. Không hề thất vọng.',
    'Hiệu quả đúng như quảng cáo. Dùng được khoảng 2 tuần đã thấy cải thiện rõ rệt.',
    'Sản phẩm chính hãng, giao nhanh. Chất lượng tốt, đáng giá tiền.',
    'Da mình cải thiện hẳn sau khi dùng, không còn bị khô hay kích ứng nữa.',
    'Kết cấu nhẹ, thấm nhanh, không nhờn. Hoàn toàn phù hợp với da dầu của mình.',
  ],
  negative: [
    'Không hiệu quả như mong đợi. Dùng 2 tuần chưa thấy thay đổi gì.',
    'Gây kích ứng cho da tôi. Phải ngừng sử dụng ngay.',
    'Mùi hôi khó chịu. Không muốn mua lại lần nữa.',
    'Giá quá đắt so với chất lượng. Có thể tìm thứ tốt hơn với giá rẻ hơn.',
    'Bị nổi mụn sau khi dùng 1 tuần, da phản ứng xấu.',
  ],
  neutral: [
    'Sản phẩm bình thường. Hiệu quả cơ bản, không có gì đặc biệt.',
    'OK nhưng chưa chắc có lần nữa không. Thử xem có tốt hơn không.',
    'Cũng được, mua vì giá rẻ. Dùng được một thời gian rồi thôi.',
    'Bình thường thôi. Có ích nhưng không phải là cứu tinh.',
  ],
};

const keywords = {
  positive: ['hiệu quả', 'tốt', 'an toàn', 'dịu nhẹ', 'mịn màng', 'sạch', 'ẩm', 'yêu thích'],
  negative: ['kích ứng', 'không hiệu quả', 'tệ', 'lãng phí tiền', 'mụn', 'khô'],
  neutral: ['sản phẩm', 'bình thường', 'tạm được', 'ổn'],
};

function generateContentHash(content) {
  return crypto.createHash('md5').update(content).digest('hex');
}

function getRandomDate(daysAgo = 180) {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
  return date;
}

function generateReviews(products) {
  const reviews = [];
  const sources = ['shopee', 'tiki', 'lazada', 'forum'];

  products.forEach((product) => {
    if (product.status !== 'done' || product.totalReviews === 0) return;

    sources.forEach((source) => {
      const sourceCount = product.sourceStats[source] || 0;
      for (let i = 0; i < sourceCount; i++) {
        const rand = Math.random();
        let sentiment, reviewText, kws;

        if (rand < product.sentimentRatio.positive) {
          sentiment = 'positive';
          reviewText = reviewTemplates.positive[Math.floor(Math.random() * reviewTemplates.positive.length)];
          kws = keywords.positive.slice(0, 2 + Math.floor(Math.random() * 3));
        } else if (rand < product.sentimentRatio.positive + product.sentimentRatio.negative) {
          sentiment = 'negative';
          reviewText = reviewTemplates.negative[Math.floor(Math.random() * reviewTemplates.negative.length)];
          kws = keywords.negative.slice(0, 1 + Math.floor(Math.random() * 2));
        } else {
          sentiment = 'neutral';
          reviewText = reviewTemplates.neutral[Math.floor(Math.random() * reviewTemplates.neutral.length)];
          kws = keywords.neutral.slice(0, 2);
        }

        reviews.push({
          productId: product._id.toString(),
          source,
          content: reviewText,
          contentHash: generateContentHash(reviewText + product._id + source + i),
          date: getRandomDate(),
          rating:
            sentiment === 'positive'
              ? 4 + Math.random()
              : sentiment === 'negative'
              ? 1 + Math.random() * 2
              : 3 + Math.random(),
          sentiment,
          keywords: kws,
          relevantBenefits: product.claimedBenefits.slice(
            0,
            1 + Math.floor(Math.random() * product.claimedBenefits.length),
          ),
          rawUrl: `https://${source}.vn/review-${Math.random().toString(36).substr(2, 9)}`,
        });
      }
    });
  });

  return reviews;
}

async function seedDatabase() {
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    const db = client.db(DB_NAME);

    console.log('🌱 Bắt đầu seed dữ liệu...');

    const productsWithIds = products.map((p) => ({ ...p, _id: new ObjectId() }));
    const reviews = generateReviews(productsWithIds);

    await db.collection('products').deleteMany({});
    try {
      await db.collection('products').dropIndexes();
    } catch (_) {}
    console.log('✓ Xóa products cũ');

    await db.collection('reviews').deleteMany({});
    try {
      await db.collection('reviews').dropIndexes();
    } catch (_) {}
    console.log('✓ Xóa reviews cũ');

    const productResult = await db.collection('products').insertMany(productsWithIds);
    console.log(`✓ Inserted ${productResult.insertedCount} products`);

    const reviewResult = await db.collection('reviews').insertMany(reviews);
    console.log(`✓ Inserted ${reviewResult.insertedCount} reviews`);

    await db.collection('products').createIndex({ name: 'text', brand: 'text' });
    await db.collection('products').createIndex({ brand: 1 });
    await db.collection('products').createIndex({ status: 1 });
    await db.collection('products').createIndex({ overallScore: -1 });
    await db.collection('reviews').createIndex({ productId: 1 });
    await db.collection('reviews').createIndex({ productId: 1, sentiment: 1 });
    await db.collection('reviews').createIndex({ productId: 1, source: 1 });
    await db.collection('reviews').createIndex(
      { productId: 1, contentHash: 1 },
      { unique: true },
    );
    console.log('✓ Created indexes');

    console.log('\n✨ Seed dữ liệu thành công!');
    console.log(`📊 ${productsWithIds.length} sản phẩm | ${reviews.length} đánh giá`);
    productsWithIds.forEach((p) => {
      console.log(`   • ${p.name} — score ${p.overallScore ?? 'pending'}`);
    });
  } catch (error) {
    console.error('❌ Lỗi khi seed dữ liệu:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seedDatabase();
