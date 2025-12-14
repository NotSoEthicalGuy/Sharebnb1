const pool = require('./db');

async function setupDatabase() {
  try {
    console.log('Setting up ShareBnb database...');
    
    // Create users table
    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        avatar VARCHAR(500),
        phone VARCHAR(20),
        bio TEXT,
        is_host BOOLEAN DEFAULT FALSE,
        is_verified BOOLEAN DEFAULT FALSE,
        role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        is_banned BOOLEAN DEFAULT FALSE,
        ban_reason TEXT,
        banned_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        CONSTRAINT prevent_admin_ban CHECK (NOT (role = 'admin' AND is_banned = TRUE))
      );
    `;
    
    // Create properties table
    const createPropertiesTable = `
      CREATE TABLE IF NOT EXISTS properties (
        id SERIAL PRIMARY KEY,
        owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        address VARCHAR(500) NOT NULL,
        city VARCHAR(100) NOT NULL,
        state VARCHAR(100),
        country VARCHAR(100) NOT NULL,
        zip_code VARCHAR(20),
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        price_per_night DECIMAL(10, 2) NOT NULL,
        max_guests INTEGER NOT NULL DEFAULT 1,
        bedrooms INTEGER NOT NULL DEFAULT 1,
        bathrooms DECIMAL(3, 1) NOT NULL DEFAULT 1.0,
        property_type VARCHAR(50) NOT NULL,
        amenities TEXT[],
        house_rules TEXT,
        cancellation_policy VARCHAR(100) DEFAULT 'moderate',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    // Create property_images table
    const createPropertyImagesTable = `
      CREATE TABLE IF NOT EXISTS property_images (
        id SERIAL PRIMARY KEY,
        property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
        image_url VARCHAR(500) NOT NULL,
        caption VARCHAR(255),
        is_primary BOOLEAN DEFAULT FALSE,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    // Create bookings table
    const createBookingsTable = `
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
        guest_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        check_in DATE NOT NULL,
        check_out DATE NOT NULL,
        guests INTEGER NOT NULL DEFAULT 1,
        total_price DECIMAL(10, 2) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        payment_status VARCHAR(20) DEFAULT 'pending',
        special_requests TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    // Create reviews table
    const createReviewsTable = `
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
        booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
        reviewer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        review_text TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    // Create user_reviews table (for host/guest reviews)
    const createUserReviewsTable = `
      CREATE TABLE IF NOT EXISTS user_reviews (
        id SERIAL PRIMARY KEY,
        reviewee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        reviewer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        review_text TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    // Create favorites table
    const createFavoritesTable = `
      CREATE TABLE IF NOT EXISTS favorites (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, property_id)
      );
    `;

    // Create conversations table
    const createConversationsTable = `
      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        participant1_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        participant2_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        last_message TEXT,
        last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        CONSTRAINT different_participants CHECK (participant1_id != participant2_id),
        CONSTRAINT ordered_participants CHECK (participant1_id < participant2_id),
        UNIQUE(participant1_id, participant2_id)
      );
    `;

    // Create messages table
    const createMessagesTable = `
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER REFERENCES conversations(id) ON DELETE CASCADE,
        sender_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;
    
    // Create indexes for better performance
    const createIndexes = [
      'CREATE INDEX IF NOT EXISTS idx_properties_owner_id ON properties(owner_id);',
      'CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);',
      'CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price_per_night);',
      'CREATE INDEX IF NOT EXISTS idx_properties_active ON properties(is_active);',
      'CREATE INDEX IF NOT EXISTS idx_bookings_property_id ON bookings(property_id);',
      'CREATE INDEX IF NOT EXISTS idx_bookings_guest_id ON bookings(guest_id);',
      'CREATE INDEX IF NOT EXISTS idx_bookings_dates ON bookings(check_in, check_out);',
      'CREATE INDEX IF NOT EXISTS idx_reviews_property_id ON reviews(property_id);',
      'CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);',
      'CREATE INDEX IF NOT EXISTS idx_conversations_participants ON conversations(participant1_id, participant2_id);',
      'CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at DESC);',
      'CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id, created_at);',
      'CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);',
      'CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);'
    ];
    
    // Execute all table creation queries
    await pool.query(createUsersTable);
    console.log(' Users table created successfully');
    
    await pool.query(createPropertiesTable);
    console.log(' Properties table created successfully');
    
    await pool.query(createPropertyImagesTable);
    console.log(' Property images table created successfully');
    
    await pool.query(createBookingsTable);
    console.log(' Bookings table created successfully');
    
    await pool.query(createReviewsTable);
    console.log(' Reviews table created successfully');
    
    await pool.query(createUserReviewsTable);
    console.log(' User reviews table created successfully');
    
    await pool.query(createFavoritesTable);
    console.log(' Favorites table created successfully');

    await pool.query(createConversationsTable);
    console.log(' Conversations table created successfully');

    await pool.query(createMessagesTable);
    console.log(' Messages table created successfully');
    
    // Create indexes
    for (const indexQuery of createIndexes) {
      await pool.query(indexQuery);
    }
    console.log(' Database indexes created successfully');
    
    // Check tables
    const tables = ['users', 'properties', 'property_images', 'bookings', 'reviews', 'user_reviews', 'favorites', 'conversations', 'messages'];
    for (const table of tables) {
      const checkTable = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [table]);
      
      console.log(`📋 ${table} table structure:`);
      checkTable.rows.forEach(row => {
        console.log(`  - ${row.column_name}: ${row.data_type}`);
      });
    }
    
    console.log(' ShareBnb database setup complete!');
    process.exit(0);
    
  } catch (error) {
    console.error(' Database setup failed:', error);
    process.exit(1);
  }
}

setupDatabase();
