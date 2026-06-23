ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS image_url TEXT;

UPDATE public.vehicles SET image_url = CASE
  WHEN lower(model) LIKE '%swift%' THEN 'https://images.unsplash.com/photo-1549924231-f129b911e442?w=1200&q=80'
  WHEN lower(model) LIKE '%creta%' OR lower(model) LIKE '%suv%' THEN 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1200&q=80'
  WHEN lower(model) LIKE '%innova%' OR lower(model) LIKE '%ertiga%' OR lower(model) LIKE '%mpv%' THEN 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80'
  WHEN lower(model) LIKE '%city%' OR lower(model) LIKE '%verna%' OR lower(model) LIKE '%sedan%' THEN 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=80'
  WHEN lower(model) LIKE '%nexon%' OR lower(model) LIKE '%ev%' THEN 'https://images.unsplash.com/photo-1593941707882-a5bac6861d75?w=1200&q=80'
  WHEN lower(model) LIKE '%fortuner%' OR lower(model) LIKE '%endeavour%' THEN 'https://images.unsplash.com/photo-1567808291548-fc3ee04dbcf0?w=1200&q=80'
  ELSE 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=1200&q=80'
END
WHERE image_url IS NULL;