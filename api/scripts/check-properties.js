const pool = require('../db');

async function checkProperties() {
  try {
    console.log('Checking properties and their images...\n');

    // Check properties
    const propertiesQuery = `
      SELECT p.id, p.title, p.owner_id, COUNT(pi.id) as image_count
      FROM properties p
      LEFT JOIN property_images pi ON p.id = pi.property_id
      GROUP BY p.id, p.title, p.owner_id
      ORDER BY p.id
    `;

    const propertiesResult = await pool.query(propertiesQuery);
    console.log(`Found ${propertiesResult.rows.length} properties:`);

    for (const property of propertiesResult.rows) {
      console.log(`- Property ${property.id}: "${property.title}" (${property.image_count} images)`);
    }

    console.log('\n');

    // Check property images
    const imagesQuery = `
      SELECT pi.id, pi.property_id, pi.image_url, pi.is_primary, pi.display_order
      FROM property_images pi
      ORDER BY pi.property_id, pi.display_order
    `;

    const imagesResult = await pool.query(imagesQuery);
    console.log(`Found ${imagesResult.rows.length} property images:`);

    for (const image of imagesResult.rows) {
      console.log(`- Image ${image.id}: Property ${image.property_id}, Primary: ${image.is_primary}, URL: ${image.image_url}`);
    }

    console.log('\n');

    // Check bookings with property images
    const bookingsQuery = `
      SELECT b.id, b.property_id, p.title as property_title, pi.image_url as property_image
      FROM bookings b
      JOIN properties p ON b.property_id = p.id
      LEFT JOIN property_images pi ON p.id = pi.property_id AND pi.is_primary = true
      LIMIT 10
    `;

    const bookingsResult = await pool.query(bookingsQuery);
    console.log(`Sample of ${bookingsResult.rows.length} bookings with property images:`);

    for (const booking of bookingsResult.rows) {
      console.log(`- Booking ${booking.id}: "${booking.property_title}" - Image: ${booking.property_image || 'NULL'}`);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error checking properties:', error);
    process.exit(1);
  }
}

checkProperties();
