ALTER TABLE studio_images ADD COLUMN image_data BYTEA;
ALTER TABLE studio_images ADD COLUMN content_type VARCHAR(100);
ALTER TABLE studio_images ALTER COLUMN image_url DROP NOT NULL;
