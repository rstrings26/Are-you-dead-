-- The person's own words on the button, shown to family after a tap. NULL = the usual "I'm okay".
ALTER TABLE users ADD COLUMN say TEXT;
