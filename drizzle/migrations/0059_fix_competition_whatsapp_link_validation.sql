ALTER TABLE public.competitions DROP CONSTRAINT competitions_whatsapp_url_host;
ALTER TABLE public.competitions ADD CONSTRAINT competitions_whatsapp_url_host CHECK (whatsapp_url IS NULL OR (whatsapp_url ~ '^https://(chat\.whatsapp\.com|wa\.me)/[A-Za-z0-9_/?=&.%+\-]+$' AND char_length(regexp_replace(whatsapp_url, '^https://(chat\.whatsapp\.com|wa\.me)/', '')) BETWEEN 1 AND 300));
DO $$ BEGIN
 IF NOT ('https://chat.whatsapp.com/D2KVULMvl0OAnFAhhjpQ7r?s=cl&p=i&iam=2' ~ '^https://(chat\.whatsapp\.com|wa\.me)/[A-Za-z0-9_/?=&.%+\-]+$') THEN RAISE EXCEPTION 'Valid WhatsApp group link rejected'; END IF;
 IF ('https://example.com/test' ~ '^https://(chat\.whatsapp\.com|wa\.me)/[A-Za-z0-9_/?=&.%+\-]+$') THEN RAISE EXCEPTION 'Unapproved host accepted'; END IF;
END $$;