import { Injectable, Inject, NotFoundException, ForbiddenException } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class PropertiesService {
  constructor(@Inject('DATABASE_POOL') private pool: Pool) {}

  async create(propertyData: any, ownerId: number) {
    const {
      title,
      description,
      address,
      city,
      state,
      country,
      zip_code,
      latitude,
      longitude,
      price_per_night,
      max_guests,
      bedrooms,
      bathrooms,
      property_type,
      amenities,
      house_rules,
      cancellation_policy,
    } = propertyData;

    const pricePerNight = price_per_night ? parseFloat(price_per_night) : null;
    const maxGuests = max_guests ? parseInt(max_guests, 10) : 1;
    const bedroomsCount = bedrooms ? parseInt(bedrooms, 10) : 1;
    const bathroomsCount = bathrooms ? parseFloat(bathrooms) : 1.0;
    const lat = latitude ? parseFloat(latitude) : null;
    const lng = longitude ? parseFloat(longitude) : null;

    const stateValue = state && state.trim() !== '' ? state : null;
    const zipCode = zip_code && zip_code.trim() !== '' ? zip_code : null;
    const houseRules = house_rules && house_rules.trim() !== '' ? house_rules : null;

    let amenitiesArray = null;
    if (amenities) {
      if (Array.isArray(amenities)) {
        amenitiesArray = amenities.length > 0 ? amenities : null;
      } else {
        amenitiesArray = [amenities];
      }
    }

    const query = `
      INSERT INTO properties (
        owner_id, title, description, address, city, state, country,
        zip_code, latitude, longitude, price_per_night, max_guests,
        bedrooms, bathrooms, property_type, amenities, house_rules,
        cancellation_policy, created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, NOW())
      RETURNING *
    `;

    const values = [
      ownerId,
      title,
      description,
      address,
      city,
      stateValue,
      country,
      zipCode,
      lat,
      lng,
      pricePerNight,
      maxGuests,
      bedroomsCount,
      bathroomsCount,
      property_type,
      amenitiesArray,
      houseRules,
      cancellation_policy || 'moderate',
    ];

    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async findById(id: number) {
    const query = `
      SELECT p.*, u.name as owner_name, u.avatar as owner_avatar,
             AVG(r.rating) as average_rating,
             COUNT(r.id) as review_count
      FROM properties p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN reviews r ON p.id = r.property_id
      WHERE p.id = $1 AND p.is_active = true
      GROUP BY p.id, u.name, u.avatar
    `;
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async findByOwner(ownerId: number) {
    const query = `
      SELECT p.*, u.name as owner_name, u.avatar as owner_avatar,
             COALESCE(AVG(r.rating), 0) as average_rating,
             COUNT(r.id) as review_count
      FROM properties p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN reviews r ON p.id = r.property_id
      WHERE p.owner_id = $1
      GROUP BY p.id, u.name, u.avatar
      ORDER BY p.created_at DESC
    `;
    const result = await this.pool.query(query, [ownerId]);

    const propertiesWithImages = await Promise.all(
      result.rows.map(async (property) => {
        try {
          const images = await this.getPropertyImages(property.id);
          return {
            ...property,
            images: images || [],
          };
        } catch (imageError) {
          return {
            ...property,
            images: [],
          };
        }
      }),
    );

    return propertiesWithImages;
  }

  async search(searchParams: any) {
    let query = `
      SELECT p.*, u.name as owner_name,
             AVG(r.rating) as average_rating,
             COUNT(r.id) as review_count
      FROM properties p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN reviews r ON p.id = r.property_id
      WHERE p.is_active = true
    `;

    const values = [];
    let paramCount = 0;

    if (searchParams.city) {
      paramCount++;
      query += ` AND LOWER(p.city) LIKE LOWER($${paramCount})`;
      values.push(`%${searchParams.city}%`);
    }

    if (searchParams.country) {
      paramCount++;
      query += ` AND LOWER(p.country) LIKE LOWER($${paramCount})`;
      values.push(`%${searchParams.country}%`);
    }

    if (searchParams.minPrice) {
      paramCount++;
      query += ` AND p.price_per_night >= $${paramCount}`;
      values.push(searchParams.minPrice);
    }

    if (searchParams.maxPrice) {
      paramCount++;
      query += ` AND p.price_per_night <= $${paramCount}`;
      values.push(searchParams.maxPrice);
    }

    if (searchParams.guests) {
      paramCount++;
      query += ` AND p.max_guests >= $${paramCount}`;
      values.push(searchParams.guests);
    }

    if (searchParams.propertyType) {
      paramCount++;
      query += ` AND LOWER(p.property_type) = LOWER($${paramCount})`;
      values.push(searchParams.propertyType);
    }

    if (searchParams.amenities && searchParams.amenities.length > 0) {
      paramCount++;
      query += ` AND p.amenities && $${paramCount}`;
      values.push(searchParams.amenities);
    }

    query += ` GROUP BY p.id, u.name`;

    if (searchParams.sortBy) {
      switch (searchParams.sortBy) {
        case 'price_low':
          query += ` ORDER BY p.price_per_night ASC`;
          break;
        case 'price_high':
          query += ` ORDER BY p.price_per_night DESC`;
          break;
        case 'rating':
          query += ` ORDER BY average_rating DESC NULLS LAST`;
          break;
        default:
          query += ` ORDER BY p.created_at DESC`;
      }
    } else {
      query += ` ORDER BY p.created_at DESC`;
    }

    if (searchParams.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(searchParams.limit);

      if (searchParams.offset) {
        paramCount++;
        query += ` OFFSET $${paramCount}`;
        values.push(searchParams.offset);
      }
    }

    const result = await this.pool.query(query, values);

    const propertiesWithImages = await Promise.all(
      result.rows.map(async (property) => {
        try {
          const images = await this.getPropertyImages(property.id);
          return {
            ...property,
            images: images || [],
          };
        } catch (imageError) {
          return {
            ...property,
            images: [],
          };
        }
      }),
    );

    return propertiesWithImages;
  }

  async update(id: number, propertyData: any, userId: number) {
    const property = await this.findById(id);
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.owner_id !== userId) {
      throw new ForbiddenException('Unauthorized: You can only update your own properties');
    }

    const {
      title,
      description,
      address,
      city,
      state,
      country,
      zip_code,
      latitude,
      longitude,
      price_per_night,
      max_guests,
      bedrooms,
      bathrooms,
      property_type,
      amenities,
      house_rules,
      cancellation_policy,
    } = propertyData;

    const query = `
      UPDATE properties 
      SET title = $1, description = $2, address = $3, city = $4, state = $5,
          country = $6, zip_code = $7, latitude = $8, longitude = $9,
          price_per_night = $10, max_guests = $11, bedrooms = $12,
          bathrooms = $13, property_type = $14, amenities = $15,
          house_rules = $16, cancellation_policy = $17, updated_at = NOW()
      WHERE id = $18
      RETURNING *
    `;

    const values = [
      title,
      description,
      address,
      city,
      state,
      country,
      zip_code,
      latitude,
      longitude,
      price_per_night,
      max_guests,
      bedrooms,
      bathrooms,
      property_type,
      amenities,
      house_rules,
      cancellation_policy,
      id,
    ];

    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async delete(id: number, userId: number) {
    const property = await this.findById(id);
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.owner_id !== userId) {
      throw new ForbiddenException('Unauthorized: You can only delete your own properties');
    }

    const query = 'UPDATE properties SET is_active = false WHERE id = $1 RETURNING id';
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async getPropertyImages(propertyId: number) {
    const query = `
      SELECT * FROM property_images 
      WHERE property_id = $1 
      ORDER BY is_primary DESC, display_order ASC, created_at ASC
    `;
    const result = await this.pool.query(query, [propertyId]);
    return result.rows;
  }

  async addPropertyImage(imageData: any, userId: number) {
    const { property_id } = imageData;
    const property = await this.findById(property_id);
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    if (property.owner_id !== userId) {
      throw new ForbiddenException('Unauthorized: You can only add images to your own properties');
    }

    const { image_url, caption, is_primary, display_order } = imageData;

    const query = `
      INSERT INTO property_images (property_id, image_url, caption, is_primary, display_order)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const values = [property_id, image_url, caption, is_primary, display_order];
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async getAll(includeInactive = true) {
    let query = `
      SELECT p.*, u.name as owner_name, u.avatar as owner_avatar,
             AVG(r.rating) as average_rating,
             COUNT(r.id) as review_count
      FROM properties p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN reviews r ON p.id = r.property_id
    `;
    
    if (!includeInactive) {
      query += ` WHERE p.is_active = true`;
    }
    
    query += ` GROUP BY p.id, u.name, u.avatar ORDER BY p.created_at DESC`;
    
    const result = await this.pool.query(query);
    
    const propertiesWithImages = await Promise.all(
      result.rows.map(async (property) => {
        try {
          const images = await this.getPropertyImages(property.id);
          return {
            ...property,
            images: images || [],
          };
        } catch (imageError) {
          return {
            ...property,
            images: [],
          };
        }
      }),
    );

    return propertiesWithImages;
  }

  async findByIdForAdmin(id: number) {
    const query = `
      SELECT p.*, u.name as owner_name, u.avatar as owner_avatar,
             AVG(r.rating) as average_rating,
             COUNT(r.id) as review_count
      FROM properties p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN reviews r ON p.id = r.property_id
      WHERE p.id = $1
      GROUP BY p.id, u.name, u.avatar
    `;
    const result = await this.pool.query(query, [id]);
    return result.rows[0];
  }

  async adminUpdate(id: number, propertyData: any) {
    const property = await this.findByIdForAdmin(id);
    if (!property) {
      throw new NotFoundException('Property not found');
    }

    const {
      title,
      description,
      address,
      city,
      state,
      country,
      zip_code,
      latitude,
      longitude,
      price_per_night,
      max_guests,
      bedrooms,
      bathrooms,
      property_type,
      amenities,
      house_rules,
      cancellation_policy,
      is_active,
    } = propertyData;

    const query = `
      UPDATE properties 
      SET title = $1, description = $2, address = $3, city = $4, state = $5,
          country = $6, zip_code = $7, latitude = $8, longitude = $9,
          price_per_night = $10, max_guests = $11, bedrooms = $12,
          bathrooms = $13, property_type = $14, amenities = $15,
          house_rules = $16, cancellation_policy = $17, 
          is_active = COALESCE($18, is_active), updated_at = NOW()
      WHERE id = $19
      RETURNING *
    `;

    const values = [
      title,
      description,
      address,
      city,
      state,
      country,
      zip_code,
      latitude,
      longitude,
      price_per_night,
      max_guests,
      bedrooms,
      bathrooms,
      property_type,
      amenities,
      house_rules,
      cancellation_policy,
      is_active,
      id,
    ];

    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async adminDelete(id: number) {
    const query = 'DELETE FROM properties WHERE id = $1 RETURNING id';
    const result = await this.pool.query(query, [id]);
    if (result.rows.length === 0) {
      throw new NotFoundException('Property not found');
    }
    return { id: result.rows[0].id };
  }
}

